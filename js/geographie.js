/*
 * LA GÉOGRAPHIE DES CLUBS (V35, mécanique neuve 9) : où joue chaque franchise des données, pour les cartes qui lisent la
 * carte du continent — le voisin, la province ou l'État, l'altitude, le fuseau. Pur : une table et quatre lectures.
 * Une franchise déménagée garde son propre code (QUE et COL, WIN et WPG, AFM et CGY) : chacun est où il jouait.
 *
 * [ville, région, latitude, longitude, altitude en mètres, fuseau (0 l'Est, 1 le Centre, 2 les Rocheuses, 3 le Pacifique)]
 */
const GEO = {
  MTL: ['Montréal', 'Québec', 45.50, -73.57, 30, 0], QUE: ['Québec', 'Québec', 46.81, -71.21, 60, 0],
  TOR: ['Toronto', 'Ontario', 43.64, -79.38, 80, 0], OTT: ['Ottawa', 'Ontario', 45.30, -75.93, 100, 0],
  BOS: ['Boston', 'Massachusetts', 42.37, -71.06, 5, 0], HFD: ['Hartford', 'Connecticut', 41.77, -72.68, 20, 0],
  BUF: ['Buffalo', 'État de New York', 42.88, -78.88, 180, 0], NYR: ['New York', 'État de New York', 40.75, -73.99, 10, 0],
  NYI: ['Long Island', 'État de New York', 40.72, -73.59, 20, 0], NJD: ['Newark', 'New Jersey', 40.73, -74.17, 10, 0],
  PHI: ['Philadelphie', 'Pennsylvanie', 39.90, -75.17, 10, 0], PIT: ['Pittsburgh', 'Pennsylvanie', 40.44, -79.99, 230, 0],
  WSH: ['Washington', 'District de Columbia', 38.90, -77.02, 20, 0], CAR: ['Raleigh', 'Caroline du Nord', 35.80, -78.72, 120, 0],
  FLA: ['Sunrise', 'Floride', 26.16, -80.33, 3, 0], TBL: ['Tampa', 'Floride', 27.94, -82.45, 5, 0],
  ATL: ['Atlanta', 'Géorgie', 33.76, -84.40, 300, 0], AFM: ['Atlanta', 'Géorgie', 33.76, -84.40, 300, 0],
  CBJ: ['Columbus', 'Ohio', 39.97, -83.01, 230, 0], CLE: ['Cleveland', 'Ohio', 41.50, -81.69, 200, 0],
  DET: ['Détroit', 'Michigan', 42.34, -83.06, 180, 0],
  CHI: ['Chicago', 'Illinois', 41.88, -87.67, 180, 1], STL: ['Saint-Louis', 'Missouri', 38.63, -90.20, 140, 1],
  KCS: ['Kansas City', 'Missouri', 39.10, -94.58, 270, 1], MIN: ['Saint Paul', 'Minnesota', 44.94, -93.10, 240, 1],
  MNS: ['Bloomington', 'Minnesota', 44.85, -93.24, 250, 1], NSH: ['Nashville', 'Tennessee', 36.16, -86.78, 150, 1],
  DAL: ['Dallas', 'Texas', 32.79, -96.81, 130, 1], WIN: ['Winnipeg', 'Manitoba', 49.89, -97.14, 230, 1],
  WPG: ['Winnipeg', 'Manitoba', 49.89, -97.14, 230, 1],
  CGY: ['Calgary', 'Alberta', 51.04, -114.05, 1045, 2], EDM: ['Edmonton', 'Alberta', 53.55, -113.49, 670, 2],
  COL: ['Denver', 'Colorado', 39.75, -105.01, 1609, 2], CLR: ['Denver', 'Colorado', 39.75, -105.01, 1609, 2],
  ARI: ['Glendale', 'Arizona', 33.53, -112.26, 330, 2], PHX: ['Phoenix', 'Arizona', 33.45, -112.07, 330, 2],
  UTA: ['Salt Lake City', 'Utah', 40.77, -111.90, 1288, 2],
  VAN: ['Vancouver', 'Colombie-Britannique', 49.28, -123.11, 5, 3], SEA: ['Seattle', 'Washington', 47.62, -122.35, 50, 3],
  VGK: ['Las Vegas', 'Nevada', 36.10, -115.18, 610, 3], LAK: ['Los Angeles', 'Californie', 34.04, -118.27, 90, 3],
  ANA: ['Anaheim', 'Californie', 33.81, -117.88, 50, 3], SJS: ['San José', 'Californie', 37.33, -121.90, 25, 3],
  CGS: ['Oakland', 'Californie', 37.75, -122.20, 10, 3],
};
/* Les seuils : un voisin est à une nuit d'autobus ; l'altitude, celle où les visiteurs manquent de souffle. */
export const GEOGRAPHIE = { VOISIN_KM: 650, ALTITUDE_M: 1000 };

/* Où joue un club : { ville, region, lat, lon, alt, fuseau }, ou null pour un club que la table ne connaît pas. */
export function lieuDe(tag) {
  const x = GEO[tag];
  return x ? { ville: x[0], region: x[1], lat: x[2], lon: x[3], alt: x[4], fuseau: x[5] } : null;
}
/* La distance à vol d'oiseau, en kilomètres (null si l'un des deux est inconnu). */
function distanceKm(a, b) {
  const p = lieuDe(a), q = lieuDe(b);
  if (!p || !q) return null;
  const r = Math.PI / 180, dLat = (q.lat - p.lat) * r, dLon = (q.lon - p.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p.lat * r) * Math.cos(q.lat * r) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}
/* Ce que deux clubs sont l'un pour l'autre : { km, voisins, memeRegion, fuseaux (l'écart), region }. */
export function entreDeux(a, b) {
  const p = lieuDe(a), q = lieuDe(b), km = distanceKm(a, b);
  if (!p || !q) return { km: null, voisins: false, memeRegion: false, fuseaux: 0, region: null };
  return { km, voisins: km <= GEOGRAPHIE.VOISIN_KM, memeRegion: p.region === q.region, fuseaux: Math.abs(p.fuseau - q.fuseau), region: p.region === q.region ? p.region : null };
}
