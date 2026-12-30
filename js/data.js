/**
 * Chargeur de données à trois niveaux.
 *
 *   1. shard  — data/seasons/<saison>.json, même origine, aucun souci de CORS
 *   2. live   — api.nhle.com, cotes calculées dans le navigateur
 *   3. seed   — data/seed.json, filet hors ligne
 *
 * Chaque saison chargée est mise en cache dans IndexedDB, clé par saison ET
 * par RATINGS_VERSION.
 */

import { buildSeasonShard, RATINGS_VERSION } from './ratings.js';

const API = 'https://api.nhle.com/stats/rest/en';
const DB_NAME = 'cap82';
const STORE = 'seasons';

export const state = {
  index: null,      // { seasons: [...], hasShards: bool }
  liveOK: null,     // null = pas encore testé
  source: null,     // 'shard' | 'live' | 'seed'
  seed: null,
};

/* ---------- IndexedDB ---------- */

function openDB() {
  return new Promise((res, rej) => {
    const rq = indexedDB.open(DB_NAME, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
    rq.onsuccess = () => res(rq.result);
    rq.onerror = () => rej(rq.error);
  });
}

async function cacheGet(key) {
  try {
    const db = await openDB();
    return await new Promise(res => {
      const rq = db.transaction(STORE).objectStore(STORE).get(key);
      rq.onsuccess = () => res(rq.result || null);
      rq.onerror = () => res(null);
    });
  } catch { return null; }
}

/*
 * LE CLONE SE FAIT AVANT LA PREMIÈRE ATTENTE. `cachePut` n'est pas attendu
 * par l'appelant : le shard est retourné tout de suite, et `getShard`
 * (js/game.js) sort aussitôt les cotes `o d r c v` des objets joueurs vers
 * le coffre privé. Quand le `put` arrivait après `await openDB()`, il
 * clonait des joueurs DÉJÀ dépouillés — et à la visite suivante, servie du
 * cache, tout le monde valait 50 : Lemieux 1986-87 « Middle 6 » au deuxième
 * trio, Ponikarovsky « Top 6 » parce que sa saison, elle, venait d'être
 * chargée fraîche. On fige donc une copie pendant qu'elle est entière.
 */
async function cachePut(key, val) {
  let copie;
  try { copie = structuredClone(val); } catch { copie = JSON.parse(JSON.stringify(val)); }
  try {
    const db = await openDB();
    db.transaction(STORE, 'readwrite').objectStore(STORE).put(copie, key);
  } catch { /* cache best-effort */ }
}

/** Un shard mis en cache avant le correctif ci-dessus n'a plus de cotes : on le jette. */
const cacheEntier = shard => !!shard?.players?.length && shard.players.some(p => p.o !== undefined);

export async function cacheClear() {
  try {
    const db = await openDB();
    db.transaction(STORE, 'readwrite').objectStore(STORE).clear();
  } catch { /* ignore */ }
}

/* ---------- API en direct ---------- */

const seasonId = label => {
  const y = parseInt(label.slice(0, 4), 10);
  return `${y}${y + 1}`;
};

async function apiGet(path, params) {
  const url = `${API}/${path}?` + new URLSearchParams(params);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()).data || [];
}

/** Teste une fois si le navigateur peut joindre l'API (CORS). */
async function probeLive() {
  if (state.liveOK !== null) return state.liveOK;
  try {
    const d = await apiGet('skater/summary', {
      limit: 1, sort: 'points', cayenneExp: 'seasonId=20232024 and gameTypeId=2',
    });
    state.liveOK = d.length > 0;
  } catch {
    state.liveOK = false;
  }
  return state.liveOK;
}

async function fetchLive(label, minGP) {
  const sid = seasonId(label);
  const exp = `seasonId=${sid} and gameTypeId=2`;
  const fact = `gamesPlayed>=${minGP}`;

  const [skaters, goalies] = await Promise.all([
    apiGet('skater/summary', { limit: -1, sort: 'points', cayenneExp: exp, factCayenneExp: fact }),
    apiGet('goalie/summary', { limit: -1, sort: 'wins', cayenneExp: exp, factCayenneExp: fact }),
  ]);

  let realtime = null;
  if (parseInt(label.slice(0, 4), 10) >= 2005) {
    try {
      const rows = await apiGet('skater/realtime', { limit: -1, sort: 'hits', cayenneExp: exp });
      realtime = Object.fromEntries(rows.map(r => [r.playerId, r]));
    } catch { /* facultatif */ }
  }

  return buildSeasonShard(label, skaters, goalies, realtime, minGP);
}

/* ---------- index ---------- */

export async function loadIndex() {
  try {
    const r = await fetch('data/index.json', { cache: 'no-cache' });
    if (r.ok) {
      const idx = await r.json();
      if (idx.seasons?.length) {
        state.index = { ...idx, hasShards: true };
        return state.index;
      }
    }
  } catch { /* pas de shards */ }

  // pas de shards : on se rabat sur le seed pour connaître les saisons dispo
  const seed = await loadSeed();
  const live = await probeLive();

  state.index = {
    seasons: live ? allSeasonLabels() : (seed ? seed.seasons : []),
    minGP: seed?.minGP ?? 10,
    hasShards: false,
  };
  return state.index;
}

/* La saison en cours entre au jeu à la mi-saison (JP, 30 déc. 2026 ; scripts/build_shards.py `saison_jouable`) ; sans shards, la date en tient lieu : le 1er janvier. */
function allSeasonLabels() {
  const out = [];
  const now = new Date();
  const end = now.getFullYear() - 1;
  for (let y = 1970; y <= end; y++) out.push(`${y}-${String(y + 1).slice(2)}`);
  return out;
}

async function loadSeed() {
  if (state.seed !== undefined && state.seed !== null) return state.seed;
  try {
    const r = await fetch('data/seed.json');
    state.seed = r.ok ? await r.json() : null;
  } catch { state.seed = null; }
  return state.seed;
}

/* ---------- chargement d'une saison ---------- */

const inflight = new Map();

export function loadSeason(label) {
  if (inflight.has(label)) return inflight.get(label);
  const p = _loadSeason(label).finally(() => inflight.delete(label));
  inflight.set(label, p);
  return p;
}

async function _loadSeason(label) {
  const key = `${label}@${RATINGS_VERSION}`;

  // La saison en cours se relit quand l'index la dit plus fraîche (`du`, le jour de sa lecture), et une dernière fois finie.
  const enCours = state.index?.enCours, du = enCours?.saison === label ? enCours.du : null;
  const garde = await cacheGet(key), hit = garde && cacheEntier(garde) ? garde : null;
  if (hit && (hit.du || null) === du) return hit;

  const minGP = state.index?.minGP ?? 10;

  // 1. shard
  if (state.index?.hasShards) {
    try {
      const r = await fetch(`data/seasons/${label}.json`, du || hit ? { cache: 'no-cache' } : undefined);
      if (r.ok) {
        const shard = await r.json();
        state.source = 'shard';
        cachePut(key, shard);
        return shard;
      }
    } catch { /* on descend d'un niveau */ }
  }
  if (hit) return hit;   // sans réseau : celle qu'on avait

  // 2. API en direct
  if (await probeLive()) {
    try {
      const shard = await fetchLive(label, minGP);
      state.source = 'live';
      cachePut(key, shard);
      return shard;
    } catch { /* on descend d'un niveau */ }
  }

  // 3. seed
  const seed = await loadSeed();
  if (seed) {
    const players = seed.players.filter(p => p.s === label);
    if (players.length) {
      state.source = 'seed';
      return { season: label, minGP: seed.minGP, v: RATINGS_VERSION, players };
    }
  }

  throw new Error(`Saison ${label} introuvable`);
}

/** Précharge sans bloquer et sans lever d'erreur. */
export function prefetch(labels) {
  for (const l of labels) loadSeason(l).catch(() => {});
}
