"""
LES VISAGES DÉTOURÉS (JP, 25 déc. 2026 : « mettre face avec whole arena en background comme à la télé ») : img/faces/{id}.webp, le fond
de studio retiré des portraits de img/mugs qui en ont un, et data/faces.json : { detoures : [ids], cadres : [ids gardés dans leur cadre] }.
Un portrait déjà transparent sert tel quel. À la main, quand des portraits s'ajoutent (rien de tout ça n'est chargé par le jeu) :
  pip install pillow numpy opencv-python-headless ai-edge-litert ; le modèle selfie_segmentation.tflite de mediapipe (Apache 2.0)
  python3 scripts/faces.py selfie_segmentation.tflite
Le modèle trouve la personne, GrabCut suit le bord des cheveux ; un masque douteux (il touche trop le haut ou les côtés) reste dans son cadre.
"""
import glob
import json
import os
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from ai_edge_litert.interpreter import Interpreter
from PIL import Image

ICI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MODELE = sys.argv[1] if len(sys.argv) > 1 else ''


def detourer(im):
    """Rend l'image détourée (RVBA) et son masque de 0 à 1."""
    it = detourer.it
    a = np.asarray(im.convert('RGB'))
    h, w = a.shape[:2]
    it.set_tensor(it.get_input_details()[0]['index'], (cv2.resize(a, (256, 256)).astype(np.float32) / 255)[None])
    it.invoke()
    m = cv2.resize(it.get_tensor(it.get_output_details()[0]['index'])[0, ..., 0], (w, h))
    g = np.where(m > .95, 1, np.where(m > .5, 3, np.where(m > .08, 2, 0))).astype(np.uint8)
    try:
        cv2.grabCut(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
    except cv2.error:
        pass   # tout blanc ou tout noir : le masque du modèle suffit
    k = ((g == 1) | (g == 3)).astype(np.uint8)
    n, ou, s, _ = cv2.connectedComponentsWithStats(k)
    if n > 1:
        k = (ou == 1 + np.argmax(s[1:, 4])).astype(np.uint8)
    k = cv2.erode(cv2.morphologyEx(k, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), np.ones((3, 3), np.uint8))
    return Image.fromarray(np.dstack([a, (cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.3) * 255).astype(np.uint8)]), 'RGBA'), k, m


def douteux(k, m):
    h, w = k.shape
    haut, cotes = k[:3].mean(), max(k[: h // 2, :3].mean(), k[: h // 2, -3:].mean())
    flou = ((m > .2) & (m < .8)).mean()
    accord = ((k > 0) & (m > .5)).sum() / max(1, ((k > 0) | (m > .5)).sum())
    return haut > .45 or cotes > .3 or not .22 < k.mean() < .85 or accord < .86 or flou > .12


def un(f):
    if not hasattr(detourer, 'it'):
        detourer.it = Interpreter(MODELE, num_threads=1)
        detourer.it.allocate_tensors()
    im, i = Image.open(f), os.path.basename(f)[:-5]
    if im.mode == 'RGBA' and (np.asarray(im)[..., 3] < 20).mean() > .05:
        return None
    o, k, m = detourer(im)
    if douteux(k, m):
        return i, False
    o.save(os.path.join(ICI, 'img/faces', f'{i}.webp'), quality=82)
    return i, True


if __name__ == '__main__':
    os.makedirs(os.path.join(ICI, 'img/faces'), exist_ok=True)
    with Pool() as p:
        r = [x for x in p.map(un, sorted(glob.glob(os.path.join(ICI, 'img/mugs/*.webp'))), 16) if x]
    d = {'detoures': [i for i, ok in r if ok], 'cadres': [i for i, ok in r if not ok]}
    with open(os.path.join(ICI, 'data/faces.json'), 'w') as f:
        json.dump(d, f, separators=(',', ':'))
    print(len(d['detoures']), 'détourés ;', len(d['cadres']), 'gardés dans leur cadre')
