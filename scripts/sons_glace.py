"""
Monte la banque de sons de Sur glace (sons/*.mp3, js/sons-banque.js) à partir d'enregistrements CC0 (sons/SOURCES.txt).

    python3 scripts/sons_glace.py <dossier des sources>     (ffmpeg, numpy et py7zr ; le dossier se remplit au premier passage)

Chaque coup est coupé à son attaque et mis au même niveau au-dessus de 300 Hz (ce qu'un téléphone rend). Chaque foule est
redressée vers un même spectre, celui d'une foule qui crie de loin, et sa boucle se referme en fondu. À la fin, la table
`PRISES` à recopier dans js/sons-banque.js.
"""
import glob, json, os, subprocess, sys, urllib.request, zipfile
import numpy as np
import py7zr

SR = 48000
S = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sons')
OGA = 'https://opengameart.org/sites/default/files/'
SOURCES = [OGA + '100-CC0-wood-metal-SFX.zip', OGA + '100-CC0-SFX_0.zip', OGA + 'ding_-_starninjas.zip', OGA + 'crowd_shouting_0.ogg',
           OGA + 'applause-clapping-church-crowd-immersive.wav', OGA + 'thwack-1.0.zip', OGA + 'sfx_breaking_and_falling.zip', OGA + 'sfx_100_v2.zip',
           OGA + '52_cc0_drums_and_synths_.zip', OGA + 'swoshes.7z', OGA + 'corsica_s-snow_shoes.7z', OGA + 'independent_nu_ljudbank-hits_and_punches.7z',
           'https://cdn.freesound.org/previews/328/328623_5649321-hq.mp3', 'https://cdn.freesound.org/previews/464/464364_9739291-hq.mp3']
os.makedirs(S, exist_ok=True)
for u in SOURCES:
    f = os.path.join(S, os.path.basename(u))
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
b=np.zeros(int((pos+.1)*SR),np.float32)
for i,a in morceaux: b[i:i+len(a)]+=a
def ecrire(n,b,ch,k):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-c:a','libmp3lame','-b:a',k,'-ar','44100',f'{OUT}/{n}.mp3'],input=b.astype(np.float32).tobytes(),check=True)
    print(n,round(len(b)/SR,1),'s',os.path.getsize(f'{OUT}/{n}.mp3')//1024,'ko')
ecrire('coups',b,1,'112k')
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
print('PRISES de js/sons-banque.js :'); [print(f'  {n}: {json.dumps(v)},') for n, v in table.items()]
