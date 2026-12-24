import sys; sys.path.insert(0,'/tmp/son')
from lire import *
import os,json,subprocess
S='/tmp/son/src/'; OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
WM=S+'x_100-CC0-wood-metal-SFX/'; SF=S+'x_100-CC0-SFX_0/'; D=S+'x_ding_-_starninjas/'
import glob
def tr(p): return (glob.glob(p,recursive=True) or [None])[0]
COUPS={ # nom: (fichier, durée max s)
 'bois1':('wood_hit_01',.25),'bois2':('wood_hit_06',.2),'bois3':('wood_hit_03',.25),'bois4':('wood_hit_02',.25),
 'mat1':('wood_hit_07',.2),'mat2':('wood_hit_05',.2),'mat3':('wood_hammer_01',.25),
 'sourd1':('wood_hit_04',.3),'sourd2':('wood_slam_01',.3),'sourd3':('slam_04',.35),
 'bande1':('wood_close_02',.4),'bande2':('slam_03',.5),'bande3':('wood_slam_03',.4),'bande4':('slam_01',.5),
 'baie1':('metal_sheet_02',.4),'baie2':('metal_sheet_05',.4),
 'poteau1':('ding.1',1.3),'poteau2':('ding.4',.9)}
def onset(a):
    e=np.abs(a); return max(0,int(np.argmax(e>.12*e.max()))-48)
pos=.1; morceaux=[]; table={}
def ajoute(n,a,fin=.03):
    global pos
    a=a.copy(); f=min(len(a),int(fin*SR)); a[-f:]*=np.linspace(1,0,f); a*=.9/np.abs(a).max(); F=np.fft.rfft(a); q=np.fft.rfftfreq(len(a),1/SR); h=np.fft.irfft(F*(q/300)**2/np.sqrt(1+(q/300)**4),len(a)); r=np.sqrt(np.convolve(h**2,np.ones(960)/960,'same').max()); k=.2/r
    a=a*k if k<1 else np.tanh(a*k)*min(1,1); print(n,'gain',round(float(k),2))
    table[n]=[round(pos,3),round(len(a)/SR,3)]; morceaux.append((int(round(pos*SR)),a)); pos=round(pos+len(a)/SR+.12,3)
for n,(f,d) in COUPS.items():
    a=lire(tr(f'{S}x_*/**/{f}.ogg')); o=onset(a); ajoute(n,a[o:o+int(d*SR)])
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
stade=lire(S+'328623_5649321.mp3',2)
ecrire('foule-clameur',norm(boucle(stade[int(52.6*SR):int(68.6*SR)])),2,'96k')
ecrire('foule-but',norm(stade[int(40*SR):int(47.1*SR)]),2,'96k')
m=lire(S+'crowd_shouting_0.ogg',2); print('murmure',len(m)/SR); ecrire('foule-murmure',norm(boucle(m[int(1*SR):int(20*SR)])),2,'80k')
c=lire(S+'applause-clapping-church-crowd-immersive.wav',2); ecrire('foule-mains',norm(c[int(6*SR):int(13*SR)]),2,'80k')
json.dump(table,open('/tmp/son/table.json','w')); print(json.dumps(table))
