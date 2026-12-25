"""
Les tounes d'orgue de Sur glace (JP, 24 déc. 2026 : « Plus de tounes d'orgue »), et une fanfare de cuivres : sons/orgue.mp3.

Un orgue à roues phoniques synthétisé ici (les tirettes, la percussion, le haut-parleur qui tourne) joue des airs écrits
plus bas. Aucun enregistrement : que des airs du domaine public (l'auteur et l'année à côté) ou écrits pour le jeu.
La fanfare « Charge ! » des arénas (1946) n'y est pas : elle a un auteur.

  python3 scripts/sons_orgue.py            (numpy, ffmpeg ; quelques secondes) écrit le fichier et imprime `AIRS`

Un air : (tempo en noires par minute, la main droite, l'accompagnement, la manière).
  main droite    « Do5 » s'écrit C5, puis « : » et sa durée en noires ; r, un silence ; # et b
  accompagnement un accord (C, Am, G7…) et sa durée ; `pompe` : la basse sur le temps, l'accord entre ; `tenu` : posé dessous
"""
import json, os, re, subprocess, sys
import numpy as np

SR = 44100
SORTIE = os.path.join(os.path.dirname(__file__), '..', 'sons', 'orgue.mp3')
NOTES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
ACCORDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 10), 'dim': (0, 3, 6)}

AIRS = {
    # ---- écrits pour le jeu ----
    'ouverture': (150, 'C4:.7 C#4:.65 D4:.6 Eb4:.55 E4:.5 F4:.45 F#4:.4 G4:2.4', 'C:.7 C#:.65 D:.6 Eb:.55 E:.5 F:.45 F#:.4 G:2.4', 'plaque'),
    'but': (150, 'C5:.25 E5:.25 G5:.25 C6:.5 C5:.75 F5:.5 G5:2', 'r:1.25 C:.75 F:.5 G:2', 'plaque'),
    'appel': (168, 'E5:.5 G5:.5 A5:1 r:2 E5:.5 G5:.5 A5:1 r:2 E5:.5 G5:.5 A5:.5 G5:.5 A5:.5 B5:.5 C6:1.5', 'C:4 C:4 Am:1 F:1 G:1 C:1.5', 'tenu'),
    # ---- les arrêts de jeu ----
    'toreador': (112, 'C5:1 D5:.75 C5:.25 A4:1 A4:1 A4:.75 G4:.25 A4:.75 Bb4:.25 A4:2 Bb4:1 G4:.75 C5:.25 A4:2 F4:1 D4:.75 G4:.25 C4:1.5', 'F:4 F:4 C7:2 F:2 Dm:1 G7:1 C:1.5', 'pompe'),   # Bizet, Carmen, 1875
    'guillaume-tell': (152, 'G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 D5:.5 E5:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 C5:.25 E5:.25 E5:.5 D5:.5 B4:.5 '
                             'G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 G4:.5 G4:.25 G4:.25 C5:.5 D5:.5 E5:.5 C5:.25 E5:.25 G5:1 F5:.17 E5:.16 D5:.17 C5:.5 E5:.5 C5:1',
                       'C:2 C:2 C:2 G7:2 C:2 C:2 C:1 G7:1 C:2', 'pompe'),   # Rossini, 1829
    'alouette': (138, 'C5:1.5 D5:.5 E5:1 E5:1 D5:.5 C5:.5 D5:.5 E5:.5 C5:1 G4:1 C5:1.5 D5:.5 E5:1 E5:1 D5:.5 C5:.5 D5:.5 E5:.5 C5:2', 'C:4 G7:2 C:2 C:4 G7:2 C:2', 'pompe'),   # traditionnel
    'cucaracha': (176, 'C5:.5 C5:.5 C5:.5 F5:1.5 A5:1 C5:.5 C5:.5 C5:.5 F5:1.5 A5:1 r:1.5 F5:1.5 F5:.5 E5:.5 E5:.5 D5:.5 D5:.5 C5:2', 'r:1.5 F:4 F:4 F:2 G7:2 C:2', 'pompe'),   # traditionnel
    'nuit': (138, 'G5:1 r:.5 D5:.5 G5:1 r:.5 D5:.5 G5:.5 D5:.5 G5:.5 B5:.5 D6:1 r:1 C6:1 r:.5 A5:.5 C6:1 r:.5 A5:.5 C6:.5 A5:.5 F#5:.5 A5:.5 D5:1.5', 'G:4 G:4 D7:4 D7:3.5', 'tenu'),   # Mozart, 1787
    'donna': (168, 'E5:1 E5:1 E5:1 G5:1.5 F5:.5 D5:1 D5:1 D5:1 D5:1 F5:1.5 E5:.5 C5:1 E5:1 D5:1 C5:1 G5:1 B4:1 D5:1 C5:2', 'C:3 G7:3 G7:3 C:3 C:3 G7:3 C:2', 'valse'),   # Verdi, Rigoletto, 1851
    'walkyries': (88, 'F#4:.25 B4:.75 F#4:.25 B4:.5 D5:1.5 B4:1.5 D5:.75 B4:.25 D5:.5 F#5:1.5 D5:1.5 F#5:.75 D5:.25 F#5:.5 A5:1.5 A4:1.5 D5:.75 A4:.25 D5:.5 F#5:2.2', 'r:.25 Bm:4.5 Bm:4.5 D:4.5 D:3.7', 'tenu'),   # Wagner, 1870
    'montagne': (168, 'A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:1 D#4:.5 B3:.5 D#4:1 D4:.5 Bb3:.5 D4:1 A3:.5 B3:.5 C4:.5 D4:.5 E4:.5 C4:.5 E4:.5 A4:.5 G4:.5 E4:.5 C4:.5 E4:.5 G4:2 '
                       'A4:.4 B4:.4 C5:.4 D5:.4 E5:.4 C5:.4 E5:.8 D#5:.4 B4:.4 D#5:.8 D5:.4 Bb4:.4 D5:.8 A4:.3 B4:.3 C5:.3 D5:.3 E5:.3 C5:.3 E5:.3 A5:.3 A5:1.2',
                 'Am:4 B:2 Bb:2 Am:4 C:4 Am:3.2 B:1.6 Bb:1.6 Am:2.4 Am:1.2', 'pompe'),   # Grieg, Peer Gynt, 1875
    # ---- les visiteurs punis ----
    'marche-funebre': (76, 'Bb3:1 Bb3:.75 Bb3:.25 Bb3:1 Db4:.75 C4:.25 C4:.75 Bb3:.25 Bb3:.75 A3:.25 Bb3:1.6', 'Bbm:1 Gb:1 Bbm:1 Gb:1 Bbm:1 Gb:1 Bbm:1.6', 'tenu'),   # Chopin, 1839
    'destin': (108, 'r:.25 G4:.33 G4:.33 G4:.34 Eb4:2 F4:.33 F4:.33 F4:.34 D4:2.6', 'r:6.85', 'octaves'),   # Beethoven, 5e symphonie, 1808
    'toccata': (80, 'A5:.12 G5:.12 A5:1.5 r:.4 G5:.17 F5:.17 E5:.17 D5:.17 C#5:.6 D5:1.4 r:.4 A4:.12 G4:.12 A4:1 r:.2 E4:.3 F4:.3 C#4:.3 D4:1.6', 'r:9.16', 'octaves'),   # Bach
    # ---- le but des locaux ----
    'cancan': (184, 'C5:2 D5:.5 F5:.5 E5:.5 D5:.5 G5:1 G5:1 G5:.5 A5:.5 E5:.5 F5:.5 D5:1 D5:1 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 C6:.5 B5:.5 A5:.5 G5:.5 F5:.5 E5:.5 D5:.5 C5:1.5', 'C:2 G7:2 C:4 G7:4 C:2 G7:2 C:1.5', 'pompe'),   # Offenbach, 1858
    'saints': (208, 'C5:1 E5:1 F5:1 G5:4 r:1 C5:1 E5:1 F5:1 G5:4 r:1 C5:1 E5:1 F5:1 G5:2 E5:2 C5:2 E5:2 D5:4', 'r:3 C:8 C:8 C:4 C:4 G7:4', 'pompe'),   # traditionnel
    'joie': (152, 'E5:1 E5:1 F5:1 G5:1 G5:1 F5:1 E5:1 D5:1 C5:1 C5:1 D5:1 E5:1 D5:1.5 C5:.5 C5:2', 'C:4 G7:4 C:4 G7:2 C:2', 'pompe'),   # Beethoven, 9e symphonie, 1824
    # ---- la victoire ----
    'au-revoir': (120, 'G4:1 C5:1.5 C5:.5 C5:1 E5:1 D5:1.5 C5:.5 D5:1 E5:1 C5:1.5 C5:.5 E5:1 G5:1 A5:3 A5:1 G5:1.5 E5:.5 E5:1 C5:1 D5:1.5 C5:.5 D5:1 E5:1 C5:1.5 A4:.5 A4:1 G4:1 C5:3',
                  'r:1 C:4 G7:4 C:4 F:4 C:4 G7:4 F:2 G7:2 C:3', 'tenu'),   # traditionnel (Ce n'est qu'un au revoir)
}


def hauteur(n):
    m = re.fullmatch(r'([A-G])([#b]?)(\d)', n)
    return 12 * (int(m[3]) + 1) + NOTES[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]


def accord(n):
    """« Bbm » : sa fondamentale entre fa2 et mi3, et ses trois notes."""
    m = re.fullmatch(r'([A-G])([#b]?)(m|7|dim)?', n)
    f = NOTES[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]
    basse = 41 + (f - 5) % 12
    return basse, [53 + (f + d - 5) % 12 for d in ACCORDS[m[3] or '']]


def suite(texte):
    t = 0
    for mot in texte.split():
        n, d = mot.split(':')
        yield t, n, float(d)
        t += float(d)


TIRETTES = [(.5, .5), (1.5, .28), (1, 1), (2, .55), (3, .42), (4, .2), (5, .1), (6, .1), (8, .07)]


def tuyau(b, t, midi, duree, gain, percu=0.):
    """Une note dans `b` : les tirettes, la percussion à l'attaque, un clic de touche ; elle se tait un peu avant la suivante."""
    n, rel = int(max(.05, duree) * SR), int(.05 * SR)
    x = np.arange(n + rel) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    s = sum(a * np.sin(2 * np.pi * f * h * (t + x)) for h, a in TIRETTES if f * h < 9000)
    s += percu * np.exp(-x / .11) * np.sin(2 * np.pi * f * 3 * x)
    env = np.minimum(1, x / .006)
    env[n:] *= np.linspace(1, 0, rel) ** 2
    i = int(t * SR)
    b[i:i + len(s)] += (s * env * gain)[:max(0, len(b) - i)]


def jouer(tempo, droite, gauche, maniere):
    k = 60 / tempo
    notes, accords = list(suite(droite)), list(suite(gauche))
    fin = max(notes[-1][0] + notes[-1][2], accords[-1][0] + accords[-1][2]) * k
    b = np.zeros(int((fin + .9) * SR))
    for t, n, d in notes:
        if n == 'r':
            continue
        m, tenue = hauteur(n), d * k - min(.045, d * k * .3)
        tuyau(b, t * k, m, tenue, .30, .5)
        if maniere == 'octaves':
            tuyau(b, t * k, m - 12, tenue, .2)
            tuyau(b, t * k, m - 24, tenue, .12)
    for t, n, d in accords:
        if n == 'r':
            continue
        basse, trois = accord(n)
        if maniere in ('plaque', 'tenu'):
            for m in trois + ([m + 12 for m in trois] if maniere == 'plaque' else []):
                tuyau(b, t * k, m, d * k - .04, .09)
            tuyau(b, t * k, basse, d * k - .04, .16)
            continue
        pas = 3 if maniere == 'valse' else 2 if d >= 2 else d
        u = 0.
        while u < d - 1e-6:   # la pompe : la basse, puis l'accord ; à la mesure suivante, la basse à la quinte
            grave = basse if int(u / pas) % 2 == 0 else basse - 5
            tuyau(b, (t + u) * k, grave, min(.8, d - u) * k * .8, .2)
            for v in range(1, int(pas)):
                if u + v < d - 1e-6:
                    for m in trois:
                        tuyau(b, (t + u + v) * k, m, min(.5, d - u - v) * k, .085)
            u += pas
    return cabine(b)


def cabine(b):
    """Le haut-parleur qui tourne : la hauteur et le volume bougent ensemble, 6,6 fois par seconde ; puis la lampe qui chauffe."""
    x = np.arange(len(b)) / SR
    w = 2 * np.pi * 6.6 * x
    tourne = np.interp(x + .00028 * np.sin(w), x, b) * (1 + .16 * np.cos(w))
    s = .75 * tourne + .35 * np.interp(x - .006 - .0002 * np.sin(w * .97), x, b)
    s *= .5 / np.sqrt(np.mean(s ** 2) + 1e-12) / 2.2
    return np.tanh(1.5 * s) / 1.5


# LA FANFARE DE CUIVRES (JP, 24 déc. 2026 : « Brass bonanza est mon pref »). Brass Bonanza a un auteur : celle-ci est écrite pour
# le jeu, dans l'esprit des cuivres de télé des années 70 ; ni sa mélodie, ni ses accords.
# JP, le même soir : « Plus proche de bonanza ». Ce qu'on en prend, c'est la manière : vite, les trompettes hautes en notes
# répétées, les trombones qui répondent dans leurs silences, la caisse qui pousse, et tout qui monte d'un ton à mi-chemin.
FANFARE = {
    'tempo': 156,
    'trompettes': 'F5:.33 F5:.33 F5:.34 Bb5:1 r:.5 F5:.5 Bb5:.5 C6:.5 '
                  'D6:1 r:.5 Bb5:.5 C6:.5 Bb5:.5 G5:.5 F5:.5 G5:.5 r:.5 G5:.5 Bb5:.5 F5:1.5 r:.5 '
                  'Eb5:.5 G5:.5 r:.5 Bb5:1 A5:.5 G5:1 F5:.5 F5:.5 r:.5 A5:.5 C6:1.5 r:.5 '
                  'E6:1 r:.5 C6:.5 D6:.5 C6:.5 A5:.5 G5:.5 A5:.5 r:.5 A5:.5 C6:.5 G5:1.5 r:.5 '
                  'F5:.5 A5:.5 C6:.5 D6:1 C6:.5 B5:1 C6:.33 C6:.33 C6:.34 E6:.5 r:.5 C6:2',
    'trombones': 'r:4 r:1 F4:.5 D4:.5 r:2 r:.5 G4:.5 r:2 D4:.5 F4:.5 r:4 r:3 F4:.5 F4:.5 r:1 G4:.5 E4:.5 r:2 r:.5 A4:.5 r:2 E4:.5 G4:.5 r:8',
    'accords': 'Bb:4 Bb:4 Gm:2 Bb:2 Eb:4 F7:4 C:4 Am:2 C:2 F:2 G7:2 C:4',
    'relances': (2, 18, 30),   # la caisse roule sur ces deux temps
}

def cuivre(b, t, midi, duree, gain, eclat, joueurs=3):
    """Un pupitre de cuivres : le son s'ouvre à l'attaque et brille avec le souffle ; trois musiciens, jamais tout à fait justes."""
    n = int((duree + .06) * SR)
    x, f0, h = np.arange(n) / SR, 440 * 2 ** ((midi - 69) / 12), rng.normal
    souffle = np.minimum(1, x / .028) * (.78 + .22 * np.exp(-x / .09)) * np.clip((duree + .06 - x) / .06, 0, 1)
    for _ in range(joueurs):
        d = abs(h(0, .006))
        f = f0 * 2 ** (h(0, 5) / 1200) * (1 - .035 * np.exp(-x / .018)) * (1 + .004 * np.sin(2 * np.pi * 5.6 * x + h(0, 3)) * np.clip((x - .22) / .2, 0, 1))
        phase = 2 * np.pi * np.cumsum(f) / SR
        s = np.zeros(n)
        for k in range(1, 25):
            if f0 * k > 11000:
                break
            s += np.sin(k * phase) * np.exp(-(k - 1) * f0 / (eclat * (.25 + .75 * souffle))) * (.55 if k == 1 else 1)
        i = int((t + d) * SR)
        b[i:i + n] += (s * souffle * gain / joueurs)[:max(0, len(b) - i)]


def batterie(b, t, quoi, gain):
    x = np.arange(int(.25 * SR)) / SR
    bruit = rng.normal(0, 1, len(x))
    aigu = np.diff(bruit, prepend=0)
    s = {'grosse': np.sin(2 * np.pi * (52 * x + 3.2 * (1 - np.exp(-x / .03)))) * np.exp(-x / .09),
         'claire': .5 * bruit * np.exp(-x / .07) + .5 * np.sin(2 * np.pi * 190 * x) * np.exp(-x / .05),
         'cymbale': .4 * np.diff(aigu, prepend=0) * np.exp(-x / .03),
         'eclat': .35 * aigu * np.exp(-x / .11)}[quoi]
    i = int(t * SR)
    b[i:i + len(s)] += (s * gain)[:max(0, len(b) - i)]


def fanfare():
    k = 60 / FANFARE['tempo']
    accords = [(t, d, *accord(n)) for t, n, d in suite(FANFARE['accords'])]
    fin = sum(d for _, d, *_ in accords)
    b = np.zeros(int((fin * k + 1) * SR))
    for t, n, d in suite(FANFARE['trompettes']):
        if n == 'r':
            continue
        m, tenue = hauteur(n), d * k * (.62 if d <= .5 else .9)
        trois = next(a[3] for a in reversed(accords) if a[0] <= t + 1e-6)
        dessous = sorted((v + 12 * o for v in trois for o in range(0, 3) if v + 12 * o < m - 2), reverse=True)[:2]
        cuivre(b, t * k, m, tenue, .5, 4800)                       # les trompettes, à trois voix
        for v in dessous:
            cuivre(b, t * k, v, tenue, .28, 3600, 2)
        if d >= 1:
            cuivre(b, t * k, m - 12, tenue, .24, 1800, 2)          # les notes tenues, doublées à l'octave
    for t, n, d in suite(FANFARE['trombones']):                    # la réponse, en octaves
        if n != 'r':
            for bas in (0, 12):
                cuivre(b, t * k, hauteur(n) - bas, d * k * .75, .5, 1900)
    for t, d, basse, trois in accords:
        for u in range(int(d)):
            if t + u >= fin - 2:
                break
            cuivre(b, (t + u) * k, basse - (0 if u % 2 == 0 else 5), .42 * k, .5, 700, 1)
            batterie(b, (t + u) * k, 'grosse' if u % 2 == 0 else 'claire', .8 if u % 2 == 0 else .55)
            for w in (0, .5, .75):
                batterie(b, (t + u + w) * k, 'cymbale', .2 if w == .5 else .13)
            for v in trois:                                        # les cors, à contretemps
                cuivre(b, (t + u + .5) * k, v, .2 * k, .13, 1500, 1)
        batterie(b, t * k, 'eclat', .24)
    for depart in FANFARE['relances']:
        for w in range(8):
            batterie(b, (depart + w / 4) * k, 'claire', .16 + .05 * w)
    for quoi in ('grosse', 'claire', 'eclat'):
        batterie(b, (fin - 2) * k, quoi, .8)
    s = .8 * b + .25 * np.interp(np.arange(len(b)) - .011 * SR, np.arange(len(b)), b)
    return np.tanh(1.5 * s / np.abs(s).max()) / 1.5


rng = np.random.default_rng(82)


def monter():
    pos, morceaux, table = .1, [], {}
    for nom, air in [*AIRS.items(), ('fanfare', None)]:
        a = jouer(*air) if air else fanfare()
        a *= .13 / np.sqrt(np.mean(a[:int(.8 * len(a))] ** 2))
        a[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))
        table[nom] = [round(pos, 2), round(len(a) / SR, 2)]
        morceaux.append((int(round(pos * SR)), a))
        pos = round(pos + len(a) / SR + .15, 2)
    b = np.zeros(int((pos + .1) * SR))
    for i, a in morceaux:
        b[i:i + len(a)] += a
    crete = np.abs(b).max()
    if crete > .97:
        b *= .97 / crete
    sortie = sys.argv[1] if len(sys.argv) > 1 else SORTIE
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '44100', sortie],
                   input=b.astype(np.float32).tobytes(), check=True)
    print(round(len(b) / SR, 1), 's', os.path.getsize(sortie) // 1024, 'ko, crête', round(float(crete), 2))
    print('AIRS de js/orgue.js :')
    for n, v in table.items():
        print(f"  '{n}': {json.dumps(v)}," if '-' in n else f'  {n}: {json.dumps(v)},')


if __name__ == '__main__':
    monter()
