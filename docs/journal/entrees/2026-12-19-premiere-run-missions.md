# 19 déc. 2026 - La première run : les missions du proprio, l'invite et le carnet (V34, tranche 4 ; 4.130.0, tranché par JP le 19 déc.)

**À ta première run, le proprio te demande une chose à la fois, quand elle sert (gagner un match, reposer ton gardien, ouvrir une pochette, signer un des trois joueurs…) ; chaque notion se présente une fois, à côté de son bouton, en deux phrases et son vrai chiffre ; « Compris » la range au carnet, que la pause relit. Rien ne paie, rien ne se cache : la même run qu'avant.**

- js/run.js (`MISSIONS`, `missionDuMoment`, `R.missions`, `INVITES`, `inviteDe`), js/run-scenes.js (la mission, l'invite, le carnet), js/run-jeu.js (`compris`, `carnet`), style.css. Le devis : docs/refonte-v34-4.md (quatre questions à JP). Le pourquoi : docs/decisions.md.
- Juges : `check_run` (les missions), `check_pareil` (la même saison qu'à main), `tout.mjs`, `check_mort`.
