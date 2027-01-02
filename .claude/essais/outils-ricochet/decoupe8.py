# decoupe des monstres style 8 : python3 decoupe8.py  (hash, numero, nom, retourner)
import json,sys,os
from PIL import Image
import numpy as np
from scipy import ndimage as nd
U='/mnt/user-data/uploads/Downloads/Gemini_Generated_Image_'
A_='58bfd0ddd67e2794';B_='78247758f0b1fae5';C_='8e249fe2de95bb3d';D_='ec5300e449a50c5c'
L=[(A_,0,'m-barbebraise'),(A_,1,'f-barbebraise'),(A_,2,'m-nocturnal'),(A_,3,'f-nocturnal'),(A_,4,'m-ferrail'),(A_,5,'f-ferrail'),(A_,6,'m-fournatre'),(A_,7,'f-fournatre'),
(B_,0,'m-hulotronc'),(B_,1,'f-hulotronc'),(B_,2,'m-serpentine'),(B_,3,'f-serpentine'),(B_,4,'m-morsegel'),(B_,5,'f-morsegel'),(B_,6,'m-givrepeluche'),(C_,0,'f-givrepeluche'),
(C_,1,'m-astrolourd'),(C_,2,'f-astrolourd'),(C_,3,'m-griffonroi'),(C_,4,'f-griffonroi'),(C_,5,'m-bolet'),(C_,6,'f-bolet'),
(D_,0,'m-ombrin'),(D_,1,'f-ombrin'),(D_,2,'m-rocailleux'),(D_,3,'f-rocailleux'),(D_,4,'m-girocoq'),(D_,5,'f-girocoq'),(D_,6,'m-grognenuage'),(D_,7,'f-grognenuage')]
if os.path.exists('suite.json'): L+= [tuple(x) for x in json.load(open('suite.json'))]
FL={'f-ombrin'}
os.makedirs('s8',exist_ok=True)
def coupe(h,j,nom):
    a=Image.open(U+h+('' if j==0 else f' ({j})')+'.jpeg').convert('RGB'); a.thumbnail((1400,1400),3); A=np.asarray(a).astype(int)
    sat=A.max(2)-A.min(2); w=(A.min(2)>247)&(sat<7)
    Lb,n=nd.label(w); b=set(Lb[0])|set(Lb[-1])|set(Lb[:,0])|set(Lb[:,-1]); b.discard(0); al=~np.isin(Lb,list(b))
    L3,n3=nd.label(w&al); tr=[]
    for q,sl in enumerate(nd.find_objects(L3),1):
        v=int((L3[sl]==q).sum())
        mn={'m-girocoq':0,'f-girocoq':0,'m-serpentine':200,'f-serpentine':200,'f-morsegel':9999,'f-ombrin':500}.get(nom,700)
        if 'girocoq' in nom and sl[0].start<A.shape[0]*(.62 if nom[0]=='m' else .55): mn=1e9
        if v>max(120,mn): al&=~(L3==q); tr.append(v)
    L2,n2=nd.label(al); s=nd.sum(al,L2,range(1,n2+1)); m=s.max(); al=np.isin(L2,[i+1 for i,v in enumerate(s) if v>m*.002 and v>150])
    al=nd.binary_erosion(al,iterations=2); f=nd.gaussian_filter(al.astype(float),.9)
    i=Image.fromarray(np.dstack([A,f*255]).astype('uint8')); i=i.crop(i.getchannel('A').point(lambda v:255*(v>20)).getbbox())
    if nom in FL: i=i.transpose(0)
    return i,tr
if __name__=='__main__':
    for h,j,nom in L:
        i,tr=coupe(h,j,nom); i.save(f's8/{nom}.png'); k=i.copy(); k.thumbnail((512,512),3); k.save(f's8/{nom}.webp',quality=90); print(nom,i.size,tr[:8])
