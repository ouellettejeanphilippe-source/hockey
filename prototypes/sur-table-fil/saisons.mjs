// La longueur de la saison de chaque époque, pour la part de saison qu'un joueur a jouée (V38, la fragilité).
/* La longueur d'une saison de la LNH : les matchs de chaque club (les données le confirment, 95e centile des `gp`). */
export function longueurDeSaison(s) {
  const an = Number(String(s || '').slice(0, 4));
  if (an === 1994 || an === 2012) return 48;     // les lock-out
  if (an === 2019) return 70;                    // la saison arrêtée (pandémie), environ
  if (an === 2020) return 56;
  if (an >= 1995) return 82;
  if (an >= 1992) return 84;
  if (an >= 1974) return 80;
  return 78;
}

