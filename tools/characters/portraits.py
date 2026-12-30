# chest-up portraits from the approved front pictures: background removed, logo-free, no metadata
import sys,numpy as np,cv2; from PIL import Image
exec(open('k/build.py',encoding='utf8').read().split("def bbox(a)")[0].replace("OUT=sys.argv[1]; WHO=sys.argv[2:]",""))
G=sys.argv[1]; S=[]
for n in L:
    im=img(n,'front'); a=im[:,:,3]>128; y0=np.nonzero(a.any(1))[0][0]; cx=L[n][2]; h=790; w=int(h*.8); t=y0-46; c=np.zeros((h,w,4),np.uint8); ys=max(t,0); src=im[ys:t+h,int(cx-w/2):int(cx-w/2)+w]; c[ys-t:ys-t+src.shape[0],:src.shape[1]]=src
    p=c.astype(np.float32); al=p[...,3:]/255; pm=cv2.resize(p[...,:3]*al,(560,700),interpolation=cv2.INTER_AREA); A=cv2.resize(al,(560,700),interpolation=cv2.INTER_AREA)[...,None]; o=np.dstack([pm/np.maximum(A,1e-3),A*255]).clip(0,255).astype(np.uint8)
    Image.fromarray(o).save(f'{G}/private/img/{n}.webp',quality=84,method=6); S.append(o)
import os; print({n:os.path.getsize(f'{G}/private/img/{n}.webp')//1024 for n in L})
col=[(58,92,180),(214,48,49),(33,110,255),(145,70,220),(0,160,160),(255,130,30),(140,210,40),(250,215,40)]
sh=np.hstack([(o[...,:3]*(o[...,3:]/255.)+np.array(c)*(1-o[...,3:]/255.)).astype(np.uint8)[:, :] for o,c in zip(S,col)]); Image.fromarray(cv2.resize(sh,None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA)).save(f'{G}/.shots/portraits.png')
