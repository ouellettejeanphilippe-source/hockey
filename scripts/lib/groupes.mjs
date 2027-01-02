/*
 * LES JUGES, PAR GROUPE. `quand` : les terrains qui le lancent (`toujours`, sinon un seul suffit ; `tout` les lance tous).
 * Un juge s'écrit comme on le lance, ses variables devant. `page` : dans Chromium, un à la fois, l'adresse ajoutée au bout ;
 * `parts` : sur autant d'exécuteurs. Chaque juge tourne une fois. Ce que chacun prouve : l'en-tête de son fichier, et
 * .claude/rules/tests.md.
 */
export const GROUPES = {
  commun: { quand: ['toujours'], juges: `check_terrains check_coquille check_clarte check_lexique check_lisibilite check_mort check_css
    check_encodage check_version_pr check_maj check_couches check_emojis check_mots check_verite check_neuf
    check_glace check_prolongation check_cotes check_incidents check_speciales check_fils check_histoires check_metiers
    check_au_mieux check_identite check_atelier check_pronostic check_totaux check_profil check_sauvegardes check_choix check_vie
    check_blessures check_impact check_causes check_positions check_empreinte check_familles check_gestes check_elites check_run
    check_meta check_packs check_synchro check_garde check_deck check_jeux check_repart check_passifs check_passifs_modes check_cible
    check_series_pas check_banque check_saison_unique check_accords check_revue_jouee check_palmares check_dire_plus
    check_chance_dite` },
  glace: { quand: ['glace'], juges: `check_formation check_physique check_passe check_cycle check_couverture check_encadres check_diffusion
    check_glace_feuille check_effectifs check_camera check_glace_sauvegarde check_glace_saison check_glace_rivaux check_glace_accrocs check_glace_stats check_glace_fente check_glace_saut check_squelette check_glace_lisse check_arena_art check_foule
    check_pantin check_orgue check_doigt check_glace_lumiere check_tele check_officiels check_naturel check_lecons check_arena_props check_cotes100 check_fiche
    check_glace_des check_glace_appuis mesure_maniement` },
  moteur: { quand: [], juges: `check_graine check_parts LIGUES=1:check_feuilles check_ballottage check_commentaire check_ratings check_traits check_fiches` },
  rogue: { quand: ['rogue'], juges: `GRAINES=2:check_finir BETA=0:check_run check_jambes check_repechage_choix check_dette LIGUES=4:check_gros
    check_chiffres check_lancee check_surveillance
    check_retours check_moments_si MESURE=0:N=20:check_pouvoirs check_suivis check_duel` },
  // Les buts du Rogue joués par la physique de Sur glace : l'un ou l'autre change, il tourne.
  reprises: { quand: ['glace', 'rogue'], juges: 'check_reprises' },
  table: { quand: ['table'], juges: `check_table check_tournoi check_fil check_tour MATCHS=80:check_regles check_rondelle_vue
    check_longueur` },
  navigateur: { quand: ['glace', 'table', 'rogue', 'ecran'], page: true, parts: [`check_actions smoke check_hauteur essai_820
    essai_deck essai_synchro essai_hors_reseau essai_ecrans essai_parties`] },
  'glace-ecran': { quand: ['glace', 'ecran'], page: true, parts: [
    'essai_glace_ecran essai_glace_encadres essai_glace_ecussons essai_glace_grosseur essai_glace_gestes essai_sons_glace',
    'essai_glace_nom essai_glace_but essai_glace_boutons essai_glace_saison',
    `essai_glace_doigt essai_glace_cameras essai_glace_fluide essai_glace_travail essai_glace_feuille essai_vibration essai_glace_manette`] },
  'table-ecran': { quand: ['table', 'ecran'], page: true, parts: [
    'smoke_table essai_redimension essai_tour essai_revue_table essai_eclair', 'LENT=4:smoke_table'] },
  'rogue-ecran': { quand: ['rogue', 'ecran'], page: true, parts: ['check_scene', 'essai_run essai_finir essai_un_rogue'] },
  // Seule sur son exécuteur : elle ouvre elle-même ses quatre fils.
  'rogue-mesure': { quand: ['rogue'], seul: true, juges: 'GRAINES=64:FILS=4:mesure_run' },
};
