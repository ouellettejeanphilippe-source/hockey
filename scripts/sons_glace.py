"""
Monte la banque de sons de Sur glace (sons/*.mp3, js/sons-banque.js) à partir d'enregistrements CC0 (sons/SOURCES.txt).

    python3 scripts/sons_glace.py <dossier des sources>     (ffmpeg, numpy et py7zr ; le dossier se remplit au premier passage)

Chaque coup est coupé à son attaque et mis au même niveau au-dessus de 300 Hz (ce qu'un téléphone rend). Chaque foule est
redressée vers un même spectre, celui d'une foule qui crie de loin, et sa boucle se referme en fondu. À la fin, la table
`PRISES` à recopier dans js/sons-banque.js.
"""
import glob, json, os, subprocess, sys, urllib.parse, urllib.request, zipfile
import numpy as np
import py7zr

SR = 48000
S = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sons')
OGA = 'https://opengameart.org/sites/default/files/'
USC = 'https://archive.org/download/'   # la sonothèque de l'USC (CC0) et celle du parc de Yellowstone (domaine public)
SOURCES = [OGA + '100-CC0-wood-metal-SFX.zip', OGA + '100-CC0-SFX_0.zip', OGA + 'ding_-_starninjas.zip', OGA + 'crowd_shouting_0.ogg',
           OGA + 'applause-clapping-church-crowd-immersive.wav', OGA + 'thwack-1.0.zip', OGA + 'sfx_breaking_and_falling.zip', OGA + 'sfx_100_v2.zip',
           OGA + '52_cc0_drums_and_synths_.zip', OGA + 'swoshes.7z', OGA + 'corsica_s-snow_shoes.7z', OGA + 'independent_nu_ljudbank-hits_and_punches.7z',
           OGA + 'cannon_fire_0.ogg', OGA + '25-CC0-bang-sfx.zip', OGA + 'spark.wav', OGA + 'continuousspark.wav', OGA + 'rain-thunder.ogg',
           'https://cdn.freesound.org/previews/328/328623_5649321-hq.mp3', 'https://cdn.freesound.org/previews/464/464364_9739291-hq.mp3',
           'https://cdn.freesound.org/previews/161/161996_2115985-hq.mp3', 'https://cdn.freesound.org/previews/416/416981_2780774-hq.mp3',
           'https://cdn.freesound.org/previews/542/542614_4175983-hq.mp3', 'https://cdn.freesound.org/previews/542/542620_4175983-hq.mp3',
           'https://cdn.freesound.org/previews/616/616538_97550-hq.mp3',
           USC + 'SSE_Library_ALARMS/SIREN/ALRMSirn_Hand%20Cranked%20siren_CS_USC.wav', USC + 'SSE_Library_VEHICLES/SIREN/VEHSirn_Old%20mechanical%20police%20siren_CS_USC.wav',
           USC + 'SSE_Library_ANIMALS/CAT%20WILD/ANMLWcat_Lion%20growl%20%26%20snarl_CS_USC.wav', USC + 'SSE_Library_FIRE/BURST/FIREBrst_Flame%20thrower_CS_USC.wav',
           USC + 'SSE_Library_WEAPONS/SWORD/WEAPSwrd_Sword%20fight_CS_USC.wav', USC + 'GOLD_TAPE_19_20_Bells_Buzzers/G20-07-Church%20Bell.wav',
           USC + 'GOLD_TAPE_37_Horns/G37-08-Ship%20Horn.wav', USC + 'nps-yell-sounds-coyote/02-Coyotes-Howling.mp3']
os.makedirs(S, exist_ok=True)
for u in SOURCES:
    f = os.path.join(S, urllib.parse.unquote(os.path.basename(u)))
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'sons-glace/1.0'}), timeout=60) as r: donnees = r.read()
        with open(f, 'wb') as g: g.write(donnees)
    if f.endswith('.zip'): zipfile.ZipFile(f).extractall(f[:-4])
    if f.endswith('.7z'): py7zr.SevenZipFile(f).extractall(f[:-3])

def trouver(nom):
    return next(f for e in ('', '.ogg', '.wav', '.flac', '.mp3.flac') for f in sorted(glob.glob(os.path.join(S, '**', glob.escape(nom) + e), recursive=True)) if os.path.isfile(f))
def lire(f, ch=1):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(r, np.float32)
    return a if ch == 1 else a.reshape(-1, ch)

GROUPES = {   # le groupe de prises : ses fichiers, la durée au plus (s)
    'bois': (['wood_hit_01', 'wood_hit_02', 'bfh1_hit_01', 'bfh1_hit_03', 'bfh1_hit_08', 'sfx100v2_wood_hit_03', 'hit_02'], .28),      # le frappé
    'lame': (['wood_hit_06', 'wood_hit_03', 'misc_15', 'bfh1_hit_04', 'hit_01', 'sfx100v2_door_04', 'wood_hit_07'], .2),               # la passe, le poignet
    'mat': (['wood_hit_07', 'wood_hit_05', 'wood_hammer_01', 'thwack-02', 'misc_08', 'bfh1_rock_falling_02'], .2),                     # la rondelle reçue
    'sourd': (['wood_hit_04', 'wood_slam_01', 'thwack-06', 'bfh1_hit_06', 'sfx100v2_hit_01', 'sfx100v2_hit_02'], .3),                  # la jambière
    'corps': (['hit04', 'hit05', 'hit10', 'hit14', 'hit18', 'hit23', 'hit31', 'hit32'], .4),                                          # la mise en échec
    'cuir': (['hit12', 'hit17', 'hit30', 'hit09'], .25),                                                                              # la mitaine, le poing
    'bande': (['wood_close_02', 'slam_03', 'wood_slam_03', 'slam_01', 'slam_05', 'door_close_02', 'sfx100v2_door_03', 'misc_06'], .5),
    'baie': (['metal_sheet_02', 'metal_sheet_05', 'metal_sheet_01', 'metal_sheet_04', 'metal_sheet_06'], .4),
    'verre': (['bfh1_glass_hit_01', 'bfh1_glass_hit_02'], .33),
    'fer': (['ding.1', 'ding.4', 'ding.3', 'ding.2'], 1.3),
    'fouet': (['swosh-05', 'swosh-12', 'swosh-14', 'swosh-15', 'swosh-17', 'swosh-19'], .4),                                           # le bâton qui fend l'air
    'neige': (['Corsica_S-Snow_Shoes-%02d' % k for k in (2, 7, 13, 20, 28)], .3),                                                      # la glace qui gicle
    'porte': (['door_close_01', 'door_close_04', 'wood_close_01'], .3),                                                               # la porte du banc
    'cloche': (['cowbell0', 'cowbell1'], .4),                                                                                         # un partisan
}
def onset(a):
    e=np.abs(a); return max(0,int(np.argmax(e>.12*e.max()))-48)
pos=.1; morceaux=[]; table={}
def ajoute(n,a,fin=.03):
    global pos
    a=a.copy(); f=min(len(a),int(fin*SR)); a[-f:]*=np.linspace(1,0,f); a*=.9/np.abs(a).max(); F=np.fft.rfft(a); q=np.fft.rfftfreq(len(a),1/SR); h=np.fft.irfft(F*(q/300)**2/np.sqrt(1+(q/300)**4),len(a)); r=np.sqrt(np.convolve(h**2,np.ones(960)/960,'same').max()); k=.2/r
    a=a*k if k<1 else np.tanh(a*k)
    table.setdefault(n,[]).append([round(pos,3),round(len(a)/SR,3)]); morceaux.append((int(round(pos*SR)),a)); pos=round(pos+len(a)/SR+.12,3)
for n,(fs,d) in GROUPES.items():
    for f in fs: a=lire(trouver(f)); o=onset(a); ajoute(n,a[o:o+int(d*SR)])
# LE VRAI HOCKEY : des coups pris dans des matchs et une pratique, (fichier, seconde de l'attaque), la durée ; le bruit de l'aréna
# juste avant le coup est retiré (`propre`) : sinon chaque passe ferait entendre une bouffée d'aréna.
VRAI = {
    'palet': ([(416981, 15.173), (416981, 80.102), (416981, 84.278), (416981, 87.095), (416981, 112.971), (416981, 171.544), (416981, 26.137), (542620, 112.265), (542620, 162.661)], .16),   # la rondelle sur la lame
    'claque': ([(416981, 209.024), (416981, 129.306), (416981, 87.683), (416981, 151.859), (542620, 166.658), (616538, 65.173)], .3),                                                       # le tir
    'rampe': ([(542620, 63.555), (542620, 64.451), (542620, 75.962), (542620, 173.571), (542620, 158.742), (542614, 60.26), (542614, 113.839), (542614, 91.297), (416981, 214.684), (416981, 41.285), (416981, 37.171)], .7),   # la rondelle dans la bande
    'sifflet': ([(542614, 32.203), (542614, 53.154), (542620, 154.325), (416981, 188.2)], 1),                                                                                              # l'arbitre
    'choc': ([(161996, 4.726)], .9),                                                                                                                                                         # une grosse mise en échec dans la bande
}
def propre(a, t, d, bruit, W=512, H=128):   # soustraction spectrale : `bruit`, les secondes où il n'y a que l'aréna
    w=np.hanning(W+1)[:-1]; i=int((t-.004)*SR); n=int(d*SR)
    st=lambda x: np.array([np.fft.rfft(x[k:k+W]*w) for k in range(0,len(x)-W,H)])
    N=np.sqrt((np.abs(st(a[int(bruit[0]*SR):int(bruit[1]*SR)]))**2).mean(0)); X=st(np.concatenate([np.zeros(W),a[i:i+n],np.zeros(W)]))
    g=np.sqrt(np.clip(1-(2.2*N/np.maximum(np.abs(X),1e-9))**2,0,1)); g=np.array([np.convolve(r,np.ones(5)/5,'same') for r in g]); g[1:]=np.maximum(g[1:],g[:-1]*.55); g=np.maximum(g,.03)
    g[:,np.fft.rfftfreq(W,1/SR)<90]=0; o=np.zeros(len(X)*H+W)
    for j,x in enumerate(X*g): o[j*H:j*H+W]+=np.fft.irfft(x)*w
    return (o/1.5)[W:W+n]
arenas={k: lire(glob.glob(os.path.join(S,f'{k}_*.mp3'))[0]) for k in {k for L,_ in VRAI.values() for k,_ in L}}
for n,(L,d) in VRAI.items():
    for k,t in L:
        dd=.7 if (n,k)==('sifflet',416981) else d
        ajoute(n,propre(arenas[k],t,dd,(3.5,4.1) if k==161996 else (t-.35,t-.04)),dd*.45)
# LES EFFETS DE MAISON (JP, 30 déc. 2026 : *Si tu peux avoir vrais effets, genre le canon des jackets*) : de vraies détonations, un vrai
# générateur Tesla et un vrai tonnerre, superposés ; chaque couche : (le fichier, sa seconde de départ, sa durée, où elle tombe, son niveau).
def couches(L, d, grave=1):   # `grave` : ce qui reste sous 300 Hz
    o=np.zeros(int(d*SR))
    for f,de,n,ou,k in L:
        a=lire(trouver(f))[int(de*SR):int((de+n)*SR)]; a=a[:len(o)-int(ou*SR)].copy(); q=min(len(a),int(.02*SR)); a[-q:]*=np.linspace(1,0,q)
        i=int(ou*SR); o[i:i+len(a)]+=a*k/np.abs(a).max()
    if grave < 1: F=np.fft.rfft(o); q=np.fft.rfftfreq(len(o),1/SR); o=np.fft.irfft(F*(grave+(1-grave)*np.clip((q-150)/300,0,1)),len(o))
    return o
b=np.zeros(int((pos+.1)*SR),np.float32)
for i,a in morceaux: b[i:i+len(a)]+=a
coups=b; pos=.1; morceaux=[]; prises=table; table={}   # une planche à part : seul un match chez un de ces clubs la décode
for c in ('cannon_02','cannon_04'): ajoute('canon',couches([(c,0,1.8,.01,1),('cannon_fire_0',0,2.6,0,.8),('bang_10',0,1.3,.05,.35)],2.4),1.2)
for g in (3,8):   # des arcs qui claquent, de plus en plus serrés, puis la foudre
    r=np.random.default_rng(g); t=np.cumsum(.17*.86**np.arange(9)*r.uniform(.8,1.2,9)); ajoute('foudre',couches([('spark',.08,.26,x,r.uniform(.5,.9)) for x in t]+[('continuousspark',0,.22,x,.35) for x in t]+[('rain-thunder',22.1,2.2,t[-1]+.08,1)],t[-1]+2.2),1.3)
# JP, le même jour : *Ajouter effets sonores d'autres équipes*. Une prise d'un seul enregistrement : (le fichier, sa seconde, sa durée, son fondu, ce qui reste du grave).
for n,f,de,d,fin,grave in [('sireneAMain','ALRMSirn_Hand Cranked siren_CS_USC',0,5.5,1.6,1), ('sirenePolice','VEHSirn_Old mechanical police siren_CS_USC',1.85,4.8,1.2,1), ('sirenePolice','VEHSirn_Old mechanical police siren_CS_USC',13.6,4.8,1.2,1),
                           ('fauve','ANMLWcat_Lion growl & snarl_CS_USC',3.4,3.9,.4,1), ('fauve','ANMLWcat_Lion growl & snarl_CS_USC',11.2,4.4,.6,1), ('coyotes','02-Coyotes-Howling.mp3',2.65,4.4,.8,1), ('coyotes','02-Coyotes-Howling.mp3',19,4.2,1.2,1),
                           ('flammes','FIREBrst_Flame thrower_CS_USC',17.45,3.1,.6,.3), ('flammes','FIREBrst_Flame thrower_CS_USC',25.05,3.2,.6,.3), ('bourdon','G20-07-Church Bell',2.98,5,1.5,1), ('bourdon','G20-07-Church Bell',10.25,4.6,1.5,1),
                           ('epees','WEAPSwrd_Sword fight_CS_USC',0,4.8,.2,1), ('traversier','G37-08-Ship Horn',6.5,4.15,.12,1)]:
    ajoute(n,couches([(f,de,d,0,1)],d,grave),fin)
b=np.zeros(int((pos+.1)*SR),np.float32)
for i,a in morceaux: b[i:i+len(a)]+=a
def ecrire(n,b,ch,k):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',k,'-ar','44100',f'{OUT}/{n}.mp3'],input=b.astype(np.float32).tobytes(),check=True)
    print(n,round(len(b)/SR,1),'s',os.path.getsize(f'{OUT}/{n}.mp3')//1024,'ko')
ecrire('coups',coups,1,'112k'); ecrire('maison',b,1,'80k')
def boucle(a,x=1.2): # fondu à puissance constante, fin -> début
    n=int(x*SR); w=np.linspace(0,np.pi/2,n)[:,None]; r=a[:-n].copy(); r[:n]=a[:n]*np.sin(w)+a[-n:]*np.cos(w); return r
def cible(f): # une foule qui crie, de loin : pleine de 250 à 1500 Hz, puis -10 dB par octave
    f=np.maximum(f,1); return np.where(f<250,(f/250)**1.6,np.where(f<1500,1,(f/1500)**-1.65))
def redresse(a):
    n=len(a); S=np.fft.rfft(a,axis=0); f=np.fft.rfftfreq(n,1/SR); P=(np.abs(S)**2).mean(1); C=np.concatenate([[0],np.cumsum(P)])
    lo=np.searchsorted(f,f/1.12); hi=np.maximum(np.searchsorted(f,f*1.12),lo+1); hi=np.minimum(hi,len(P)); m=np.sqrt((C[hi]-C[lo])/np.maximum(1,hi-lo))
    g=cible(f)/np.maximum(m,1e-9); g/=np.exp(np.average(np.log(g[(f>300)&(f<3000)]))); g=np.clip(g,10**(-24/20),10**(24/20)); g[f<60]=0
    return np.fft.irfft(S*g[:,None],n,axis=0).astype(np.float32)
def norm(a,r=.12):
    a=redresse(a)
    a=a-a.mean(0); a=a*r/np.sqrt(np.mean(a**2)); return np.tanh(a*1.0/.9)*.9
stade=lire(trouver('328623_5649321-hq.mp3'),2)
ecrire('foule-clameur',norm(boucle(stade[int(52.6*SR):int(68.6*SR)])),2,'96k')
# trois clameurs bout à bout, 7 s chacune (`CLAMEURS`, js/sons-banque.js) : la même ne revient pas d'un but à l'autre
ecrire('foule-but',np.concatenate([norm(stade[int(d*SR):int((d+7)*SR)]) for d in (40,12.5,2.8)]),2,'96k')
ecrire('foule-montee',norm(stade[int(28.8*SR):int(36*SR)]),2,'96k')
t=lire(trouver('464364_9739291-hq.mp3'),2); ecrire('foule-partisans',norm(t[int(66.3*SR):int(71.2*SR)]),2,'80k')
m=lire(trouver('crowd_shouting_0.ogg'),2); ecrire('foule-murmure',norm(boucle(m[int(1*SR):int(20*SR)])),2,'80k')
c=lire(trouver('applause-clapping-church-crowd-immersive.wav'),2); ecrire('foule-mains',norm(c[int(6*SR):int(13*SR)]),2,'80k')
for t, T in (('PRISES', prises), ('EFFETS', table)): print(f'{t} de js/sons-banque.js :'); [print(f'  {n}: {json.dumps(v)},') for n, v in T.items()]
