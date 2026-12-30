#!/usr/bin/env python3
"""
Bâtit les shards de saison a partir de l'API officielle de la LNH.

    python3 scripts/build_shards.py
    python3 scripts/build_shards.py --start 1970 --end 2026 --min-gp 10
    python3 scripts/build_shards.py --only 1981-82 1993-94   # refaire 2 saisons
    python3 scripts/build_shards.py --force                  # tout rebatir, meme a jour
    python3 scripts/build_shards.py --seed-only              # juste data/seed.json
    python3 scripts/build_shards.py --bios-only              # ~110 requetes : ajoute les
        # dates de naissance (bd) aux shards existants, puis --rerate
    python3 scripts/build_shards.py --clubs-only             # ~1 400 requetes : les matchs de chaque
        # joueur echange avec chacun de ses clubs (gc, gsc), puis --rerate
    python3 scripts/build_shards.py --rerate                 # sans API : refaire
        # cote globale, salaires, archetypes, zones et contrats d'entree
        # sur les shards existants (scripts/rerate.mjs), puis index et seed
    python3 scripts/build_shards.py --index-only             # sans API : juste data/index.json

Ecrit data/seasons/<saison>.json, data/index.json et data/seed.json.
Aucune dependance Python. Requiert Node pour le calcul des cotes
(scripts/rate.mjs appelle js/ratings.js, la meme implementation que le
navigateur -- une seule formule, un seul endroit a corriger).

Salaires reels : si data/salaries/<saison>.json existe
({"cap": <plafond ou plus gros budget d'equipe>, "players": {"<playerId>": <salaire>}}),
ces salaires remplacent le bareme, au prorata du plafond de l'annee.

Apres chaque build, scripts/rerate.mjs repasse sur tous les shards pour
poser les contrats d'entree (premiere saison de chaque joueur dans la
base), ce qui exige de connaitre toutes les saisons.
"""

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
SEASONS_DIR = os.path.join(DATA, "seasons")
SALARIES_DIR = os.path.join(DATA, "salaries")
BASE = "https://api.nhle.com/stats/rest/en"
UA = {"User-Agent": "Mozilla/5.0 (cap82-build)"}

# LA SAISON EN COURS ENTRE A LA MI-SAISON (JP, 30 dec. 2026 : *on est a la mi saison et c'est un echantillon valable, on
# la considere comme complete par equipe selon le nombre de matchs joues de l'equipe*). Avant (25 nov. 2026), elle attendait
# d'etre finie : le 23 nov., l'API avait rendu 145 joueurs sur 639, l'Action l'avait commite, et main etait reste rouge. Elle
# s'ecrit donc quand chaque club a joue MATCHS_POUR_ENTRER matchs, porte le jour de sa lecture (`du`), et une lecture qui
# perd des joueurs ou des matchs sur la precedente ne s'ecrit pas (`matchs_perdus`). Elle est finie quand tous ses clubs
# ont joue le meme nombre de matchs, au moins MATCHS_D_UNE_SAISON ; en juillet, quoi qu'il en soit (une saison ecourtee).
# Les saisons d'avant sont finies par definition (48 matchs en 1994-95, 68 a 71 en 2019-20).
MATCHS_POUR_ENTRER = 35
CALENDRIER = 84           # les matchs d'une saison depuis 2026-27
RECULS_MAX = 0.02   # la part des joueurs dont la ligue peut corriger les matchs a la baisse d'une lecture a l'autre
MATCHS_D_UNE_SAISON = 80
# Un shard bati de l'API tient au moins tant de joueurs par club (le plus maigre de nos 55 saisons en a 19) : en
# dessous, la reponse de l'API est tronquee et rien ne s'ecrit.
JOUEURS_PAR_CLUB_MIN = 12


def saison_courante(now=None):
    """L'annee de depart de la saison que le calendrier dit en cours : la LNH commence en octobre."""
    now = now or time.gmtime()
    return now.tm_year if now.tm_mon >= 10 else now.tm_year - 1


def matchs_des_clubs(avantages):
    return [v["gp"] for v in (avantages or {}).values() if isinstance(v, dict) and v.get("gp")]


def saison_jouable(avantages):
    """La saison en cours entre au jeu quand chaque club a joue MATCHS_POUR_ENTRER matchs."""
    gps = matchs_des_clubs(avantages)
    return bool(gps) and min(gps) >= MATCHS_POUR_ENTRER


def saison_finie(year, avantages, now=None):
    now = now or time.gmtime()
    if year != saison_courante(now) or now.tm_mon in (7, 8, 9):
        return True
    gps = matchs_des_clubs(avantages)
    return bool(gps) and min(gps) == max(gps) and min(gps) >= MATCHS_D_UNE_SAISON


def matchs_perdus(avant, apres):
    """Une lecture de la saison en cours ne perd jamais un joueur ni un match : combien ont recule depuis l'ancien shard."""
    lus = {p["id"]: p["gp"] for p in apres["players"]}
    ids = {p["id"]: p["gp"] for p in avant["players"]}
    return sum(1 for i, gp in ids.items() if lus.get(i, 0) < gp), len(ids)


def shard_retreci(shard):
    """Le club le plus maigre du shard, s'il l'est trop : (club, joueurs) ; sinon rien."""
    par_club = {}
    for p in shard["players"]:
        par_club[p["t"]] = par_club.get(p["t"], 0) + 1
    club = min(par_club, key=par_club.get) if par_club else None
    return (club, par_club.get(club, 0)) if not par_club or par_club[club] < JOUEURS_PAR_CLUB_MIN else None


# Saisons du seed hors ligne : varier les epoques et inclure des franchises disparues
SEED_SEASONS = [
    "1970-71", "1976-77", "1981-82", "1985-86", "1992-93",
    "1995-96", "2001-02", "2007-08", "2015-16", "2022-23",
]


# L'API stats/rest refuse depuis decembre 2026 les requetes d'avant (HTTP 400, « Unsupported request ») : elle veut
# isAggregate et isGame, la saison bornee (seasonId<=X and seasonId>=X : « SEASON » sinon), des pages de PAGE lignes au
# plus avec start (« PARAM » sinon, limit -1 compris) et un tri en JSON compact qui finit par l'identifiant (« SORT »
# sinon). Les appels gardent leur forme d'avant (limit -1, sort="points", seasonId=X) : `api` les traduit.
PAGE = 100
PAUSE = 0.25   # s entre deux pages : l'API est publique, on ne la martele pas
ECHECS = []    # les points qui ont echoue (refus ou reseau) : un resume de saison refuse arrete le build


def _saison_bornee(exp):
    """« seasonId=X and gameTypeId=2 » -> « gameTypeId=2 and seasonId<=X and seasonId>=X » : l'ordre compte aussi ici."""
    parts = [s.strip() for s in (exp or "").split(" and ") if s.strip()]
    saisons = [m.group(1) for s in parts for m in [re.fullmatch(r"seasonId=(\d{8})", s)] if m]
    types = [s for s in parts if s.startswith("gameTypeId")]
    reste = [s for s in parts if s not in types and not re.fullmatch(r"seasonId=\d{8}", s)]
    bornes = [f"seasonId<={x} and seasonId>={x}" for x in saisons]
    return " and ".join(types + bornes + reste)


def _tri(path, sort):
    """Le tri en JSON compact : la propriete demandee, croissante, puis l'identifiant (le joueur, ou le club pour team/*)."""
    cle = "teamId" if path.startswith("team/") else "playerId"
    # croissant, comme le tri simple d'avant (l'ordre des lignes fait les rangs a egalite : `md`, `mr`, js/ratings.js)
    ordre = [] if not sort or sort == cle else [{"property": sort, "direction": "ASC"}]
    ordre.append({"property": cle, "direction": "ASC"})
    return json.dumps(ordre, separators=(",", ":"))


def _page(path, params, tries):
    url = f"{BASE}/{path}?" + urllib.parse.urlencode(params)
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:
            if attempt == tries - 1:
                corps = ""
                if isinstance(e, urllib.error.HTTPError):
                    try:
                        corps = " " + e.read()[:120].decode("utf-8", "replace")
                    except Exception:
                        pass
                print(f"    echec {path}: {e}{corps}", file=sys.stderr)
                ECHECS.append(path)
                return None
            time.sleep(2 * (attempt + 1))
    return None


def api(path, params, tries=4):
    """Les lignes `data` d'un point de l'API ; toutes les pages, si `limit` vaut -1."""
    if path == "team":
        d = _page(path, params, tries)
        return (d or {}).get("data", [])
    # l'ordre compte (« CANONICAL_ORDER » sinon) : isAggregate, isGame, start, limit, sort, puis les filtres
    tout = params.get("limit", -1) == -1
    limite = PAGE if tout else min(int(params["limit"]), PAGE)
    filtres = {k: (_saison_bornee(v) if k == "cayenneExp" else v) for k, v in params.items() if k not in ("limit", "sort", "start")}
    lignes, start = [], int(params.get("start", 0))
    while True:
        p = {"isAggregate": "false", "isGame": "false", "start": start, "limit": limite, "sort": _tri(path, params.get("sort")), **filtres}
        d = _page(path, p, tries)
        if d is None:
            return []
        data = d.get("data", [])
        lignes.extend(data)
        start += len(data)
        if not tout or not data or start >= (d.get("total") or 0):
            return lignes
        time.sleep(PAUSE)


def fetch_season(year, min_gp):
    sid = f"{year}{year + 1}"
    exp = f"seasonId={sid} and gameTypeId=2"
    fact = f"gamesPlayed>={min_gp}"

    skaters = api("skater/summary",
                  {"limit": -1, "sort": "points", "cayenneExp": exp, "factCayenneExp": fact})
    goalies = api("goalie/summary",
                  {"limit": -1, "sort": "wins", "cayenneExp": exp, "factCayenneExp": fact})

    realtime = None
    if year >= 2005:
        rows = api("skater/realtime", {"limit": -1, "sort": "hits", "cayenneExp": exp})
        if rows:
            realtime = {str(r["playerId"]): r for r in rows if r.get("playerId")}

    # V5 : les mises au jeu prises (depuis 1997-98). Un centre qui en prend peu
    # joue a l'aile, un ailier qui en prend beaucoup depanne au centre
    # (positionsAvant, js/sim.js). Tolerant : un rapport absent ne change rien.
    if year >= 1997:
        fo = api("skater/faceoffwins", {"limit": -1, "sort": "playerId", "cayenneExp": exp})
        total = {r["playerId"]: r.get("totalFaceoffs") for r in fo if r.get("playerId")}
        for r in skaters:
            if total.get(r.get("playerId")) is not None:
                r["totalFaceoffs"] = total[r["playerId"]]

    # Annee de naissance (contrats d'entree selon l'age). Facultatif : si le
    # point bios ne repond pas, js/ratings.js retombe sur la cohorte
    # d'identifiant (scripts/rerate.mjs).
    # `fetch_bios` rend { bd, hgt, wgt } par joueur : la date seule va dans
    # birthDate. Le dict entier y allait, et js/ratings.js en gardait les dix
    # premiers caracteres, « [object Ob », pour les 40 867 joueurs du build
    # complet du 9 oct. 2026. La taille et le poids suivent par patch_bios.
    births = fetch_bios(year)
    for r in skaters + goalies:
        bd = births.get(r.get("playerId"), {}).get("bd")
        if bd:
            r["birthDate"] = bd

    return skaters, goalies, realtime


_TEAM_CODES = None


def team_codes():
    """identifiant d'equipe -> code a trois lettres, une requete pour toutes."""
    global _TEAM_CODES
    if _TEAM_CODES is None:
        rows = api("team", {})
        _TEAM_CODES = {}
        for r in rows:
            code = r.get("triCode") or r.get("rawTricode")
            if r.get("id") is not None and code:
                _TEAM_CODES[r["id"]] = code
    return _TEAM_CODES


def _champ(row, *cles):
    for k in cles:
        if k in row and row[k] is not None:
            return row[k]
    return None


def fetch_powerplay(year):
    sid = f"{year}{year + 1}"
    rows = api("team/powerplay", {"limit": -1, "cayenneExp": f"seasonId={sid} and gameTypeId=2"})
    if not rows:
        return {}
    codes = team_codes()
    out = {}
    for r in rows:
        code = codes.get(r.get("teamId")) or r.get("teamAbbrev") or r.get("triCode")
        gp = _champ(r, "gamesPlayed")
        occ = _champ(r, "ppOpportunities", "powerPlayOpportunities", "ppOpp")
        buts = _champ(r, "ppGoalsFor", "powerPlayGoalsFor", "ppGoals")
        if not code or not gp or occ is None:
            continue
        out[code] = {"gp": gp, "occ": occ, "but": buts if buts is not None else 0}
    if not out:
        print(f"    team/powerplay {sid} : champs inattendus {sorted(rows[0].keys())[:12]}...", file=sys.stderr)
    return out


def fetch_bios(year):
    """{ playerId: {bd, hgt, wgt} } pour les patineurs et gardiens de la saison.

    Le meme point de terminaison donne la date de naissance, la TAILLE (en
    pouces) et le POIDS (en livres). Le gabarit du mode bonus << Sur table >>
    (js/table.js) s'en sert : petit et rapide, moyen, matador. C'est une
    donnee mesuree de la ligue, pas un substitut tire des colonnes.
    """
    exp = f"seasonId={year}{year + 1} and gameTypeId=2"
    bios = {}
    for path in ("skater/bios", "goalie/bios"):
        for r in api(path, {"limit": -1, "sort": "playerId", "cayenneExp": exp}):
            pid = r.get("playerId")
            if not pid:
                continue
            bio = bios.setdefault(pid, {})
            bd = r.get("birthDate")
            if bd and str(bd)[:4].isdigit():
                bio["bd"] = str(bd)[:10]
            hgt, wgt = r.get("height"), r.get("weight")
            # Bornes de plausibilite : la LNH va de 5 pi 3 po a 6 pi 9 po et
            # de 150 a 265 livres. Une valeur hors de la se lit comme absente.
            if isinstance(hgt, (int, float)) and 60 <= hgt <= 84:
                bio["hgt"] = int(hgt)
            if isinstance(wgt, (int, float)) and 130 <= wgt <= 300:
                bio["wgt"] = int(wgt)
    return bios


def verifier_dates(labels):
    """Le build echoue plutot que de publier des dates de naissance illisibles.

    Une date se lit AAAA-MM-JJ ; sans elle, ni l'age, ni le contrat d'entree,
    ni les cartes des veterans et de la releve. Le build du 9 oct. 2026 a
    publie « [object Ob » partout sans que rien ne bronche.
    """
    for label in labels:
        with open(os.path.join(SEASONS_DIR, f"{label}.json"), encoding="utf-8") as f:
            joueurs = json.load(f)["players"]
        mauvaises = [p.get("bd") for p in joueurs if p.get("bd") and not re.match(r"^\d{4}-\d{2}-\d{2}$", str(p["bd"]))]
        if mauvaises:
            sys.exit(f"{label} : {len(mauvaises)} dates de naissance illisibles (ex. {mauvaises[0]!r})")


# LES MATCHS AVEC CE CLUB (JP, 20 dec. 2026 : *selon ses matchs avec ce club*). Le point summary ne donne que les totaux de
# la saison, et un joueur echange avait dans chaque club les totaux de toute sa saison (Essensa, 69 matchs a Winnipeg comme a
# Detroit, ou il en a joue 13). L'autre API publique de la LNH les donne par club : une requete par club-saison.
WEB = "https://api-web.nhle.com/v1"


def fetch_club_stats(year, clubs):
    """{ (playerId, club): {"gc": matchs avec ce club, "gsc": departs (gardien)} } ; un club qui ne repond pas est saute."""
    sid = f"{year}{year + 1}"
    par = {}
    for club in sorted(clubs):
        req = urllib.request.Request(f"{WEB}/club-stats/{club}/{sid}/2", headers=UA)
        d = None
        for attempt in range(3):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    d = json.loads(r.read().decode("utf-8"))
                break
            except Exception as e:
                if attempt == 2:
                    print(f"    echec club-stats {club} {sid}: {e}", file=sys.stderr)
                time.sleep(1 + attempt)
        time.sleep(PAUSE)
        if not d:
            continue
        for r in d.get("skaters", []):
            if r.get("playerId"):
                par[(r["playerId"], club)] = {"gc": r.get("gamesPlayed") or 0}
        for r in d.get("goalies", []):
            if r.get("playerId"):
                par[(r["playerId"], club)] = {"gc": r.get("gamesPlayed") or 0, "gsc": r.get("gamesStarted") if r.get("gamesStarted") is not None else r.get("gamesPlayed") or 0}
    return par


def patch_par_club(labels):
    """Pose `gc` (et `gsc` pour un gardien) sur les entrees des joueurs echanges (x:1) : leurs matchs avec CE club."""
    for label in labels:
        path = os.path.join(SEASONS_DIR, f"{label}.json")
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            shard = json.load(f)
        echanges = [p for p in shard["players"] if p.get("x")]
        print(f"{label}  par club ...", end=" ", flush=True)
        if not echanges:
            print("aucun joueur echange")
            continue
        par = fetch_club_stats(int(label[:4]), {p["t"] for p in echanges})
        n, absents = 0, 0
        for p in echanges:
            m = par.get((p.get("id"), p["t"]))
            if m is None:
                absents += 1
                continue
            p["gc"] = m["gc"]
            if p.get("p") == "G" and "gsc" in m:
                p["gsc"] = m["gsc"]
            n += 1
        with open(path, "w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, separators=(",", ":"))
        print(f"{n} entrees d'echanges sur {len(echanges)}" + (f", {absents} sans ligne au club" if absents else ""))


def patch_bios(labels):
    """Ajoute date de naissance (bd), taille (hgt) et poids (wgt) aux shards."""
    for label in labels:
        path = os.path.join(SEASONS_DIR, f"{label}.json")
        if not os.path.exists(path):
            continue
        print(f"{label}  bios ...", end=" ", flush=True)
        bios = fetch_bios(int(label[:4]))
        if not bios:
            print("aucune donnee")
            continue
        with open(path, encoding="utf-8") as f:
            shard = json.load(f)
        n = {"bd": 0, "hgt": 0, "wgt": 0}
        for p in shard["players"]:
            bio = bios.get(p.get("id"))
            if not bio:
                continue
            for k in ("bd", "hgt", "wgt"):
                if k in bio:
                    p[k] = bio[k]
                    n[k] += 1
        with open(path, "w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, separators=(",", ":"))
        print(f"{n['bd']} dates, {n['hgt']} tailles, {n['wgt']} poids")
        time.sleep(0.35)


# Les cinq types de tir que le plateau connait, et la lettre qu'il en garde.
# L'ordre compte : a egalite de tirs, le premier gagne, et c'est le plus
# caracteristique qui vient en premier (une deviation est une signature, un
# tir du poignet est le defaut de tout le monde).
TYPES_TIR = [
    ("D", "shotsOnNetTipIn", "shotsOnNetDeflected"),   # deviation / tir voile
    ("F", "shotsOnNetSlap"),                            # tir frappe
    ("R", "shotsOnNetBackhand"),                        # revers
    ("E", "shotsOnNetSnap"),                            # tir sur reception
    ("P", "shotsOnNetWrist"),                           # tir du poignet
]


def fetch_actions(year):
    """{ playerId: {bl, tk, gv, pd, ts} } : blocs, vols, revirements, punitions tirees et type de tir signature.

    Trois points de terminaison, trois couvertures, et il faut les connaitre :

      skater/realtime   mises en echec, TIRS BLOQUES, VOLS, REVIREMENTS
                        -> depuis 2005-06 seulement
      skater/penalties  les PUNITIONS TIREES (penaltiesDrawn : celles que
                        l'adversaire prend contre lui) -> depuis 2005-06
      skater/shottype   tirs et buts par type (poignet, frappe, sur
                        reception, revers, deviation)
                        -> depuis 2009-10 seulement

    Les saisons d'avant n'ont rien, et c'est normal : la ligue ne comptait
    pas ces gestes-la. Le plateau (js/table.js) porte un repli d'epoque pour
    chacun, comme AVANTAGES_EPOQUE le fait deja pour l'avantage numerique --
    l'action existe pour les 55 saisons, c'est l'APTITUDE qui vient d'ici
    quand la colonne existe.
    """
    exp = f"seasonId={year}{year + 1} and gameTypeId=2"
    out = {}
    # ZERO N'EST PAS UNE DONNEE. L'API rend des lignes pour 1975-76 aussi, mais
    # avec blockedShots=0 et takeaways=0 partout : la ligue ne comptait pas ces
    # gestes-la. Ecrire ces zeros dans le shard revenait a affirmer que Larry
    # Robinson n'a jamais bloque un lancer, et ca TUAIT le repli d'epoque du
    # plateau -- `ecranVaut` voyait un nombre, donc il ne retombait plus sur la
    # mesure defensive `md`. On ne garde la colonne que si la SAISON en a.
    lignes = api("skater/realtime", {"limit": -1, "sort": "playerId", "cayenneExp": exp})
    total_bl = sum((r.get("blockedShots") or 0) for r in lignes)
    total_tk = sum((r.get("takeaways") or 0) for r in lignes)
    total_gv = sum((r.get("giveaways") or 0) for r in lignes)
    for r in lignes:
        pid, gp = r.get("playerId"), r.get("gamesPlayed") or 0
        if not pid or gp < 1:
            continue
        bl, tk, gv = r.get("blockedShots"), r.get("takeaways"), r.get("giveaways")
        e = out.setdefault(pid, {})
        if total_bl > 0 and isinstance(bl, (int, float)) and bl >= 0:
            e["bl"] = round(bl / gp, 2)
        if total_tk > 0 and isinstance(tk, (int, float)) and tk >= 0:
            e["tk"] = round(tk / gp, 2)
        if total_gv > 0 and isinstance(gv, (int, float)) and gv >= 0:
            e["gv"] = round(gv / gp, 2)
    # Les punitions tirees (oct. 2026) : meme regle, zero n'est pas une donnee.
    pens = api("skater/penalties", {"limit": -1, "sort": "playerId", "cayenneExp": exp})
    total_pd = sum((r.get("penaltiesDrawn") or 0) for r in pens)
    for r in pens:
        pid, gp, pd = r.get("playerId"), r.get("gamesPlayed") or 0, r.get("penaltiesDrawn")
        if not pid or gp < 1 or total_pd <= 0 or not isinstance(pd, (int, float)) or pd < 0:
            continue
        out.setdefault(pid, {})["pd"] = round(pd / gp, 3)
    # UNE SIGNATURE, C'EST CE QUI DEPASSE LA LIGUE, pas ce qui domine son
    # propre total. Premier essai : le type le plus tire, seuil d'un quart.
    # Resultat mesure sur 2021-22 : 774 joueurs << poignet >> sur 797, 21
    # frappes, 2 sur reception, aucune deviation ni revers -- parce que TOUT
    # LE MONDE tire surtout du poignet dans la ligue moderne. On compare donc
    # la part de chaque type chez le joueur a la part du MEME type dans sa
    # saison, et on garde le plus grand ecart.
    lignes = api("skater/shottype", {"limit": -1, "sort": "playerId", "cayenneExp": exp})
    parts = {lettre: 0 for lettre, *_ in TYPES_TIR}
    total_ligue = 0
    brut = {}
    for r in lignes:
        pid = r.get("playerId")
        if not pid:
            continue
        compte = {}
        for lettre, *champs in TYPES_TIR:
            n = sum((r.get(c) or 0) for c in champs)
            compte[lettre] = n
            parts[lettre] += n
            total_ligue += n
        brut[pid] = compte
    if total_ligue < 1000:
        return out
    ligue = {k: v / total_ligue for k, v in parts.items()}
    for pid, compte in brut.items():
        total = sum(compte.values())
        if total < 20:          # moins de vingt tirs : aucune signature fiable
            continue
        meilleur, ecart_max = "P", 0
        for lettre, n in compte.items():
            part = n / total
            base = ligue.get(lettre) or 0
            if base <= 0 or part < 0.10:   # sous un dixieme de ses tirs, ce n'est pas sa signature
                continue
            ecart = part / base
            if ecart > ecart_max:
                meilleur, ecart_max = lettre, ecart
        # Sous 1,35 fois la ligue, il tire comme tout le monde : poignet.
        out.setdefault(pid, {})["ts"] = meilleur if ecart_max >= 1.35 else "P"
    return out


def patch_actions(labels):
    """Ajoute blocs (bl), vols (tk), revirements (gv), punitions tirees (pd) et type de tir signature (ts) aux shards."""
    for label in labels:
        path = os.path.join(SEASONS_DIR, f"{label}.json")
        if not os.path.exists(path):
            continue
        print(f"{label}  gestes ...", end=" ", flush=True)
        gestes = fetch_actions(int(label[:4]))
        if not gestes:
            print("rien pour cette epoque")
            time.sleep(0.35)
            continue
        with open(path, encoding="utf-8") as f:
            shard = json.load(f)
        n = {"bl": 0, "tk": 0, "gv": 0, "pd": 0, "ts": 0}
        for p in shard["players"]:
            e = gestes.get(p.get("id")) or {}
            for k in ("bl", "tk", "gv", "pd", "ts"):
                if k in e:
                    p[k] = e[k]
                    n[k] += 1
                else:
                    # La saison n'a pas la colonne : on la RETIRE, sans quoi un
                    # zero ecrit par une passe precedente resterait a mentir.
                    p.pop(k, None)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(shard, f, ensure_ascii=False, separators=(",", ":"))
        print(f"{n['bl']} blocs, {n['tk']} vols, {n['gv']} revirements, {n['pd']} punitions tirees, {n['ts']} types de tir")
        time.sleep(0.35)


def ratings_version():
    """RATINGS_VERSION lu dans js/ratings.js, la source unique des cotes.

    Sert a decider si un shard deja sur le disque a ete bati avec la formule
    courante. On lit la valeur au lieu de la recopier ici : deux definitions
    divergeraient en silence, ce que tout le reste du projet evite deja.
    """
    out = subprocess.run(
        ["node", "-e",
         "import('./js/ratings.js').then(m => console.log(m.RATINGS_VERSION))"],
        cwd=ROOT, capture_output=True, text=True, check=True)
    return int(out.stdout.strip())


def load_salaries(label):
    """Salaires reels publies pour une saison, s'ils existent (voir docstring)."""
    path = os.path.join(SALARIES_DIR, f"{label}.json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        raw = json.load(f)
    return {"cap": raw.get("cap"), "players": raw.get("players", {})}


def rerate_all():
    """Etage 2 des cotes sur tous les shards (contrats d'entree, salaires reels)."""
    try:
        subprocess.run(["node", os.path.join(ROOT, "scripts", "rerate.mjs")], check=True)
    except FileNotFoundError:
        sys.exit("Node est requis. Installe Node 18+ puis relance.")
    except subprocess.CalledProcessError as e:
        sys.exit(f"rerate.mjs a echoue : {e}")


def rate(label, min_gp, skaters, goalies, realtime, avantages=None, du=None):
    """Delegue le calcul a js/ratings.js via Node."""
    payload = json.dumps({
        "label": label, "minGP": min_gp,
        "skaters": skaters, "goalies": goalies, "realtime": realtime,
        "salaries": load_salaries(label), "avantages": avantages or {}, "du": du,
    })
    try:
        out = subprocess.run(
            ["node", os.path.join(ROOT, "scripts", "rate.mjs")],
            input=payload, capture_output=True, text=True, check=True,
        )
    except FileNotFoundError:
        sys.exit("Node est requis. Installe Node 18+ puis relance.")
    except subprocess.CalledProcessError as e:
        sys.exit(f"rate.mjs a echoue pour {label}:\n{e.stderr}")
    return json.loads(out.stdout)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", type=int, default=1970)
    ap.add_argument("--end", type=int, default=2026)
    ap.add_argument("--min-gp", type=int, default=10)
    ap.add_argument("--only", nargs="*", default=None,
                    help="refaire seulement ces saisons, format 1981-82")
    ap.add_argument("--seed-only", action="store_true")
    ap.add_argument("--force", action="store_true",
                    help="reecrire meme si le shard existe deja et est a jour")
    ap.add_argument("--refresh-current", action="store_true",
                    help="relire la saison du calendrier des la mi-saison, jusqu'a ce qu'elle soit finie (chaque lundi)")
    ap.add_argument("--index-only", action="store_true",
                    help="sans API ni recalcul : reecrire seulement data/index.json")
    ap.add_argument("--rerate", action="store_true",
                    help="sans API : refaire l'etage 2 des cotes sur les shards existants")
    ap.add_argument("--bios-only", action="store_true",
                    help="ajouter dates de naissance, tailles et poids aux shards, puis --rerate")
    ap.add_argument("--gestes-only", action="store_true",
                    help="ajouter blocs, vols, revirements, punitions tirees et type de tir aux shards (2005-06+), puis --rerate")
    ap.add_argument("--clubs-only", action="store_true",
                    help="ajouter aux joueurs echanges leurs matchs avec chacun de leurs clubs (gc, gsc), puis --rerate")
    args = ap.parse_args()

    os.makedirs(SEASONS_DIR, exist_ok=True)

    if args.bios_only:
        labels = args.only or sorted(f[:-5] for f in os.listdir(SEASONS_DIR) if f.endswith(".json"))
        patch_bios(labels)
        args.rerate = True

    if args.gestes_only:
        labels = args.only or sorted(f[:-5] for f in os.listdir(SEASONS_DIR) if f.endswith(".json"))
        patch_actions(labels)
        args.rerate = True

    if args.clubs_only:
        labels = args.only or sorted(f[:-5] for f in os.listdir(SEASONS_DIR) if f.endswith(".json"))
        patch_par_club(labels)
        args.rerate = True

    if args.rerate or args.index_only:
        years = []
    elif args.only:
        years = [int(s[:4]) for s in args.only]
    elif args.seed_only:
        years = [int(s[:4]) for s in SEED_SEASONS]
    else:
        years = list(range(args.start, args.end + 1))

    built, rebuilt, teams_seen = [], [], set()
    fetched = 0

    version = ratings_version()

    # Chaque lundi : la saison du calendrier, seulement. Elle s'ecrit des la mi-saison (`saison_jouable`) et se relit
    # jusqu'a sa fin (`saison_finie`) ; finie, les lundis d'apres la trouvent deja la.
    if args.refresh_current:
        years = [saison_courante()]
        print(f"la saison du calendrier : {years[0]}-{str(years[0] + 1)[2:]}")

    for year in years:
        label = f"{year}-{str(year + 1)[2:]}"
        path = os.path.join(SEASONS_DIR, f"{label}.json")

        # On saute un shard deja sur le disque SEULEMENT s'il a ete bati avec
        # la formule courante. Sans ce test, un changement de formule a
        # l'etage 1 (les sous-cotes, qui exigent l'API) n'entrait jamais dans
        # les donnees : le build complet voyait les fichiers en place et
        # passait son tour, en 4 secondes et sans rien dire.
        if os.path.exists(path) and not args.force and not args.seed_only:
            with open(path, encoding="utf-8") as f:
                shard = json.load(f)
            if shard.get("v") == version and not shard.get("du"):
                built.append(label)
                teams_seen.update(p["t"] for p in shard["players"])
                print(f"{label}  (deja la, v{version}, {len(shard['players'])} entrees)")
                continue
            print(f"{label}  (v{shard.get('v')} -> v{version}{', en cours' if shard.get('du') else ''}, on rebatit)")

        print(f"{label}  ...", end=" ", flush=True)
        # Unites speciales par equipe : occasions et buts en avantage numerique.
        # La ligue les compte depuis 1977-78 ; avant, le moteur garde ses reperes
        # d'epoque. Le point team/powerplay ne donne pas le code d'equipe, on le
        # retrouve par l'identifiant (voir team_codes). Tolerant : un champ
        # absent ou renomme laisse le bloc vide plutot que de casser le build.
        # la saison en cours : le minimum de matchs, au prorata de ceux que les clubs ont joues (5 sur 40 pour 10 sur 84)
        avantages = fetch_powerplay(year) if year >= 1977 else {}
        finie = saison_finie(year, avantages)
        if not finie and not saison_jouable(avantages):
            print(f"en cours : elle entrera aux donnees quand chaque club aura joue {MATCHS_POUR_ENTRER} matchs")
            continue
        gps = matchs_des_clubs(avantages)
        min_gp = args.min_gp if finie or not gps else max(1, round(args.min_gp * (sum(gps) / len(gps)) / CALENDRIER))
        skaters, goalies, realtime = fetch_season(year, min_gp)
        # L'API QUI REFUSE N'EST PAS UNE SAISON VIDE (20 dec. 2026) : ses requetes d'avant rendaient 400, le build lisait
        # « aucune donnee » et l'Action du lundi restait verte sans rien recevoir.
        if not skaters and not goalies and {"skater/summary", "goalie/summary"} & set(ECHECS):
            sys.exit(f"\n{label} : l'API a refuse les resumes de la saison ({', '.join(sorted(set(ECHECS)))}). Rien n'est ecrit.")
        if not skaters and not goalies:
            print("aucune donnee (saison annulee ou a venir)")
            continue

        shard = rate(label, min_gp, skaters, goalies, realtime, avantages, None if finie else time.strftime("%Y-%m-%d"))
        maigre = shard_retreci(shard)
        if maigre:
            sys.exit(f"\n{label} : l'API a rendu un shard retreci ({maigre[1]} joueurs pour {maigre[0]}, "
                     f"{JOUEURS_PAR_CLUB_MIN} au moins attendus). Rien n'est ecrit.")

        if os.path.exists(path) and year == saison_courante():
            with open(path, encoding="utf-8") as f:
                recules, total = matchs_perdus(json.load(f), shard)
            if recules > RECULS_MAX * total:
                sys.exit(f"\n{label} : l'API a rendu {recules} joueurs sur {total} avec moins de matchs qu'avant. Rien n'est ecrit.")

        if not args.seed_only:
            with open(path, "w", encoding="utf-8") as f:
                json.dump(shard, f, ensure_ascii=False, separators=(",", ":"))

        built.append(label)
        rebuilt.append(label)
        fetched += 1
        teams_seen.update(p["t"] for p in shard["players"])
        size = os.path.getsize(path) // 1024 if os.path.exists(path) else 0
        print(f"{len(shard['players'])} entrees, {size} Ko")
        time.sleep(0.35)

    # Un shard rebati depuis l'API repart de zero : la taille et le poids
    # (--bios-only) et les gestes (--gestes-only : blocs, vols, type de tir)
    # s'y rajoutent ici, sinon ils disparaissent. Le build complet du
    # 9 oct. 2026 les avait perdus pour toutes les saisons : le gabarit du
    # mode Sur table et le tir signature lisaient du vide.
    if rebuilt and not args.seed_only:
        patch_bios(rebuilt)
        patch_actions(rebuilt)
        patch_par_club(rebuilt)
        verifier_dates(rebuilt)

    # ---- etage 2 : contrats d'entree et salaires reels, sur tous les shards ----
    if not args.index_only and (args.rerate or (fetched and not args.seed_only)):
        print("\nrecalcul de l'etage 2 (cote globale, salaires, archetypes, zones)...")
        rerate_all()

    # ---- index ----
    if not args.seed_only:
        existing = []
        en_cours = None
        teams_seen = set()
        # L'index decrit TOUT le jeu de donnees, pas seulement ce qu'on vient
        # de rebatir : on rebalaye donc les 55 shards a chaque fois. Ce
        # rebalayage etait garde derriere `if args.rerate`, si bien qu'un
        # --only ou un --refresh-current tronquait la liste d'equipes aux
        # seules saisons traitees -- 18 equipes au lieu de 44 apres un
        # --only 1976-77 -- et retrecissait le bassin de la roulette en
        # silence.
        for label in sorted(f[:-5] for f in os.listdir(SEASONS_DIR) if f.endswith(".json")):
            with open(os.path.join(SEASONS_DIR, f"{label}.json"), encoding="utf-8") as f:
                shard = json.load(f)
            existing.append(label)
            if shard.get("du"):
                en_cours = {"saison": label, "du": shard["du"]}
            teams_seen.update(p["t"] for p in shard["players"])
        index = {
            "generated": time.strftime("%Y-%m-%d"),
            "minGP": args.min_gp,
            "seasons": existing,
            "teams": sorted(teams_seen),
            # la saison qui se joue encore, et le jour de sa lecture : js/data.js relit son shard quand il change
            **({"enCours": en_cours} if en_cours else {}),
        }
        with open(os.path.join(DATA, "index.json"), "w", encoding="utf-8") as f:
            json.dump(index, f, ensure_ascii=False, indent=1)
        print(f"\nindex.json : {len(existing)} saisons, {len(teams_seen)} equipes")

    if args.index_only:
        return

    # ---- seed ----
    seed_players, seed_labels = [], []
    for label in SEED_SEASONS:
        path = os.path.join(SEASONS_DIR, f"{label}.json")
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            shard = json.load(f)
        seed_players.extend(shard["players"])
        seed_labels.append(label)

    if seed_players:
        seed = {"minGP": args.min_gp, "seasons": seed_labels, "players": seed_players}
        seed_path = os.path.join(DATA, "seed.json")
        with open(seed_path, "w", encoding="utf-8") as f:
            json.dump(seed, f, ensure_ascii=False, separators=(",", ":"))
        print(f"seed.json  : {len(seed_labels)} saisons, "
              f"{os.path.getsize(seed_path) // 1024} Ko")


if __name__ == "__main__":
    main()
