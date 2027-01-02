import cv2,numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
def aplat(src,out,K=9,ep=9,sp=18,sr=38,trou=True):
    U=Image.open(src).convert('RGB'); U.thumbnail((1000,1000),3); A=np.asarray(U)
    w=A.min(2)>238; L,n=nd.label(w); b=set(L[0])|set(L[-1])|set(L[:,0])|set(L[:,-1]); b.discard(0); bg=np.isin(L,list(b))
    if trou:
        s=nd.sum(w,L,range(1,n+1)); 
        for j,v in enumerate(s,1):
            if 250<v<9000 and j not in b:
                m=L==j; 
                if A[m].std()<3 and A[m].mean()>252: bg|=m
    al=~bg; L2,n2=nd.label(al); s=nd.sum(al,L2,range(1,n2+1)); al=L2==1+int(np.argmax(s)); al=nd.binary_erosion(al,iterations=2)
    B=A.copy(); B[~al]=A[al].mean(0); M=cv2.pyrMeanShiftFiltering(cv2.cvtColor(B,cv2.COLOR_RGB2BGR),sp,sr); M=cv2.medianBlur(M,7); lab=cv2.cvtColor(M,cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
    X=lab[al.ravel()]; cv2.setRNGSeed(3); S=X[np.random.RandomState(1).choice(len(X),min(40000,len(X)),False)]; _,_,C=cv2.kmeans(S,K,None,(3,40,.5),4,cv2.KMEANS_PP_CENTERS)
    d=((lab[:,None]-C[None])**2).sum(2).argmin(1).reshape(al.shape)
    # contours lissés : chaque couleur est floutée puis la plus forte gagne
    G=np.stack([cv2.GaussianBlur((d==k).astype(np.float32),(0,0),2.2) for k in range(K)]); d=G.argmax(0)
    C2=C.copy(); C2[:,1:]=128+(C2[:,1:]-128)*1.18
    c=cv2.cvtColor(np.clip(C2,0,255).astype(np.uint8)[None],cv2.COLOR_LAB2RGB)[0]; R=c[d]
    p=ep+6; al=np.pad(al,p); R=np.pad(R,((p,p),(p,p),(0,0)))
    o=cv2.GaussianBlur(cv2.dilate(al.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*ep+1,)*2)).astype(np.float32),(0,0),2)>.5
    f=cv2.GaussianBlur(al.astype(np.float32),(0,0),1.2)[...,None]; R=R*f+np.array([33,18,38])*(1-f)
    a=cv2.GaussianBlur(o.astype(np.float32),(0,0),1)
    i=Image.fromarray(np.dstack([R,a*255]).astype('uint8')); i=i.crop(i.getchannel('A').getbbox()); i.thumbnail((480,480),3); i.save(out,quality=92); return i
if __name__=='__main__':
    U='/mnt/user-data/uploads/Downloads/Gemini_Generated_Image_'
    F={'fam-serpentine':'f7c989ecc1d14650','fam-hulotronc':'f7c989ecc1d14650 (1)','fam-morsegel':'f7c989ecc1d14650 (2)','fam-fournatre':'f7c989ecc1d14650 (3)','encre-serpentine':'69533445a5f2ae5c (1)'}
    W=Image.new('RGB',(5*330,350),(150,140,120))
    for j,(k,f) in enumerate(F.items()):
        i=aplat(U+f+'.jpeg',k+'-a.webp',7 if 'encre' in k else 9); i.thumbnail((320,330)); W.paste(i,(j*330+5,5),i)
    W.save('/tmp/z/s.png')
