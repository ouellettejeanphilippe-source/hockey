### 16 déc. 2026 · Sur glace : la caméra ne s'accroche plus aux zones, un peu plus loin (4.51.0)

JP, après l'essai de la 4.46.0 : *caméra qui snap pas aux zones, un peu plus loin*.

- **Plus de cadre par zone** (js/sur-glace.js, `camera`) : `NEUTRE` et le passage d'un cadre de zone à l'autre sont partis ; la caméra suit le jeu d'un seul mouvement, d'un bout à l'autre. À la bleue, l'ancien cadre la faisait voyager près de deux fois plus vite que le jeu.
- **Un peu plus loin** (`RECUL` 1,2) : sur un écran large, on voit 23 m de glace en long au lieu de 19. Au téléphone debout, rien ne change : toute la glace tenait déjà.
- **Réparé au passage** : `sw.js` déclarait `VERSION` deux fois sur main (deux PR fusionnées l'une après l'autre), une erreur de syntaxe qui empêchait le travailleur de service de se charger ; une seule ligne.

**Mesuré** (4 matchs de l'IA, caméra rejouée hors écran à 1440 × 900) : la vitesse de la caméra au 95e centile 16,1 → 11,4 m/s, ses à-coups 32 → 24 m/s², la rondelle jamais hors de l'écran.

Vérifié : `tout.mjs`, `check_mort`, un essai au navigateur. Pas vérifié : la manette en main.
