/*
 * LES VARIANTES MESURÉES — code jetable (voir LISEZ-MOI).
 *
 * Les réglages, tous lus par l'adaptateur ou par l'IA de match.mjs :
 *   equipe             le tour d'équipe : chacun de tes patineurs s'active une fois (un patin, une action), puis l'autre camp
 *   revirement         une passe, une esquive, une feinte ratées, un tir gardé finissent le tour (sinon il continue)
 *   contactRevirement  un contact raté (frapper, harponner) finit aussi le tour
 *   soutiens           le contact à soutiens et à trois issues (au sol, poussé, le frappeur hors position)
 *   prixContact        ce qu'un contact retire au frappeur, en points de dé
 *   tours              N tours d'équipe par période, au lieu des possessions
 *   poss               les possessions par période (le jeu : 14)
 *   activations        au plus N activations par tour d'équipe
 *   patinContact       jusqu'à combien de cases de patin on peut encore frapper (le jeu : 2)
 *   blitz              une pièce par tour peut patiner tout son patin ET frapper
 *   retourFinit        un tir qui laisse un retour finit aussi le tour
 *   esquiveTous        quitter un bâton collé demande une esquive à tout le monde
 *   souffle            'activation' : une activation coûte un souffle (sinon, un par geste comme aujourd'hui)
 */
const TE = { equipe: true, souffle: 'activation' };
const V2 = { ...TE, revirement: true };
const V3 = { ...V2, soutiens: true };

export const VARIANTES = {
  V0: {},
  V1: { ...TE },
  V2,
  V3,
  'V3-contact': { ...V3, contactRevirement: true },
  'V4-6': { ...V3, tours: 6 },
  'V4-8': { ...V3, tours: 8 },
  'V4-10': { ...V3, tours: 10 },
  // Les réglages essayés pour tenir les cibles
  'R-12': { ...V3, tours: 12 },
  'R-14': { ...V3, tours: 14 },
  'R-12-blitz': { ...V3, tours: 12, patinContact: 0, blitz: true },
  'R-12-contact': { ...V3, tours: 12, contactRevirement: true },
  'R-13-contact': { ...V3, tours: 13, contactRevirement: true },
  'R-14-contact': { ...V3, tours: 14, contactRevirement: true },
  'R-15-contact': { ...V3, tours: 15, contactRevirement: true },
  'R-16-contact': { ...V3, tours: 16, contactRevirement: true },
  'R-14-contact-paris-d-abord': { ...V3, tours: 14, contactRevirement: true, ordre: 'valeur' },
  'R-14-contact-sur-contre-paris': { ...V3, tours: 14, contactRevirement: true, ordreB: 'valeur' },
  'R-13-contact-sans-soutiens': { ...V2, tours: 13, contactRevirement: true },
  'R-13-contact-esquive': { ...V3, tours: 13, contactRevirement: true, esquiveTous: true },
  'R-12-act4': { ...V3, tours: 12, activations: 4 },
  'R-12-retour': { ...V3, tours: 12, retourFinit: true },
  'R-12-esquive': { ...V3, tours: 12, esquiveTous: true },
  'R-12-geste': { ...V3, tours: 12, souffle: undefined },
};
