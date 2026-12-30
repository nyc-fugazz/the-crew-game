# Clean face behind the glasses, plus real modelled frames traced from each picture.
import numpy as np,cv2,trimesh
from scipy.ndimage import gaussian_filter,gaussian_filter1d,distance_transform_edt,median_filter
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
# lens opening (x from the middle, row, rim thickness) in picture pixels; mirrored for the other side
SP={'wex':dict(off=0,eye=308,nose=361,br=(300,306.5),end=(88,299.5,308.5),tip=(97,312),col=(40,42,45),p=[(45,299,5),(27,300,5.2),(18.5,304.5,6.5),(16.5,312,6),(18,321,5),(22.5,332,4.2),(32,342,2.8),(46,345.5,1.9),(60,342,2.1),(69.5,332,2.5),(74,319,3.6),(75.5,309,5),(72.5,301.5,5.5),(60,299.3,5)]),
'fratt':dict(off=0,eye=298,nose=355,br=(288,294.5),end=(87,284.5,295.5),tip=(97,298),col=(24,15,10),p=[(45,284.5,3),(28,287,3.6),(17.5,291.5,4.5),(13.5,299,4),(14.2,312,3.1),(19,323,3.2),(29,332,2.7),(45,335.5,2.1),(60,332.5,2.3),(69.5,325,2.7),(74.5,313,2.8),(76,298,3.2),(74,288,4),(62,285,3.4)]),
'romo':dict(off=-3.6,eye=337,nose=386,br=(326,330.7),end=(91.5,322.5,335),tip=(101,338),col=(40,45,51),p=[(44,322.5,2.8),(28,325.5,3.5),(17,332.5,5),(14,341,4),(17,354,2.6),(25,365,2),(36,371,1.7),(48,372.5,1.6),(62,371,1.7),(72,365,2),(77.5,353,2.7),(79.5,340,4),(77.5,328,5),(66,323.5,3.5)])}
DONOR=dict(eye=297,nose=352)
def loop(p,k=7):
    p=np.array(p,float); n=len(p); o=[]
    for i in range(n):
        a,b,c,d=p[i-1],p[i],p[(i+1)%n],p[(i+2)%n]
        for t in np.arange(k)/k: o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    q=np.array(o); g=np.roll(q[:,:2],-1,0)-np.roll(q[:,:2],1,0); nr=np.stack([g[:,1],-g[:,0]],1); nr/=np.linalg.norm(nr,axis=1)[:,None]; c=q[:,:2].mean(0); nr*=np.sign(((q[:,:2]-c)*nr).sum(1))[:,None]; return q[:,:2],q[:,:2]+nr*q[:,2:3]
def unpaint(n,F,cx): # the picture with the glasses painted out
    S=SP[n]; k=8; m=np.zeros(F.shape[:2],np.uint8)
    pl=lambda q,v:cv2.fillPoly(m,[np.round(np.asarray(q)*k).astype(np.int32)],v,shift=3)
    I,O=loop(S['p'])
    for sg in(1,-1):
        f=lambda q:np.stack([cx+S['off']+sg*q[:,0],q[:,1]],1); c=I.mean(0); g=lambda q,d:q+(q-c)/np.linalg.norm(q-c,axis=1)[:,None]*d
        pl(f(g(O,2.6)),255); pl(f(g(I,-2.2)),0); e,y0,y1=S['end']; tx,ty=S['tip']; pl(f(np.array([(73,y0-3),(e+3,y0-3),(tx+3,ty-9),(tx+3,ty+5),(e,y1+4),(78,y1+3)],float)),255)
    for sg in(1,-1): pl(np.stack([cx+S['off']+sg*(g(I,-2.2))[:,0],g(I,-2.2)[:,1]],1),0)
    b0,b1=S['br']; pl([(cx+S['off']-15,b0-3),(cx+S['off']+15,b0-3),(cx+S['off']+13,b1+3),(cx+S['off']-13,b1+3)],255)
    if n=='romo': cv2.circle(m,(int(cx+13),350),6,255,-1)
    y0,y1,x0,x1=int(S['br'][0]-60),int(S['nose']+30),int(cx-150),int(cx+150); R=F.copy(); R[y0:y1,x0:x1,:3]=cv2.inpaint(F[y0:y1,x0:x1,:3].copy(),m[y0:y1,x0:x1],4,cv2.INPAINT_TELEA); return R
DT,DR=np.radians(1.5),1.5
def rmap(px,row,z,th0,rows): # outermost radius around the head's axis, by angle and picture row
    x=px; r=np.hypot(x,z); t=np.arctan2(x,z); i=np.round((t-th0[0])/DT).astype(int); j=np.round((row-rows[0])/DR).astype(int); ok=(i>=0)&(i<len(th0))&(j>=0)&(j<len(rows)); M=np.zeros((len(rows),len(th0))); np.maximum.at(M,(j[ok],i[ok]),r[ok]); hole=M<=0
    if hole.any(): _,ix=distance_transform_edt(hole,return_indices=True); M=M[ix[0],ix[1]]
    return M
def clean(n,bust,s,fy1,zc,donor):
    S=SP[n]; I,O=loop(S['p']); y0,y1=O[:,1].min()-7,O[:,1].max()+7; TM=np.radians(82); th=np.arange(-TM,TM+1e-6,DT); rows=np.arange(y0-6,y1+6+1e-6,DR); v=bust.vertices; row=fy1-v[:,1]/s; own=rmap(v[:,0],row,v[:,2]-zc,th,rows)
    dv,ds,dfy,dzc=donor; k=(DONOR['nose']-DONOR['eye'])/(S['nose']-S['eye']); drow=S['eye']+((dfy-dv[:,1]/ds)-DONOR['eye'])/k; dn=rmap(dv[:,0],drow,dv[:,2]-dzc,th,rows)
    f0=lambda M:(lambda a,b:a+(b-a)*np.clip((rows-y0)/(y1-y0),0,1)[:,None])(gaussian_filter1d(np.median(M[:5],0),1.5),gaussian_filter1d(np.median(M[-5:],0),1.5))
    at=abs(th)[None]; T=f0(own)+(1-sst(np.radians(42),np.radians(62),at))*(dn-f0(dn)); T=gaussian_filter(T,.8); X=np.sin(th)[None]*T/s-S['off']; b1=S['br'][1]; Rr=rows[:,None]
    keep=(1-sst(7,12,abs(X)-np.maximum(Rr-b1,0)*.22))*sst(b1+3,b1+12,Rr); keep=np.maximum(keep,np.maximum(1-sst(y0-3,y0+3,Rr),sst(y1-3,y1+3,Rr))); T=T*(1-keep)+gaussian_filter(own,.6)*keep; e=np.minimum(np.minimum(np.arange(len(rows)),np.arange(len(rows))[::-1])[:,None],np.minimum(np.arange(len(th)),np.arange(len(th))[::-1])[None]); T=T-.0012*(1-sst(0,4,e))
    tc=bust.triangles_center; ct=np.arctan2(tc[:,0],tc[:,2]-zc); cr=fy1-tc[:,1]/s; rem=(abs(ct)<TM-DT*3)&(cr>y0-1)&(cr<y1+1)
    P=np.stack([np.sin(th)[None]*T,np.repeat((fy1-rows)[:,None]*s,len(th),1),zc+np.cos(th)[None]*T],2).reshape(-1,3); a,b=np.meshgrid(np.arange(len(rows)-1),np.arange(len(th)-1),indexing='ij'); q=(a*len(th)+b).ravel(); W=len(th); fc=np.vstack([np.stack([q,q+W,q+1],1),np.stack([q+1,q+W,q+W+1],1)])
    m=trimesh.Trimesh(bust.vertices,bust.faces[~rem],process=False); m.remove_unreferenced_vertices(); return trimesh.util.concatenate([m,trimesh.Trimesh(P,fc,process=False)]),(th,rows,T)
def frames(n,s,fy1,zc,surf):
    S=SP[n]; th,rows,T=surf; from scipy.interpolate import RegularGridInterpolator as RG
    Xs=(np.sin(th)[None]*T).ravel(); Rs=np.repeat(rows,len(th)); Zs=(zc+np.cos(th)[None]*T).ravel(); from scipy.spatial import cKDTree; kt=cKDTree(np.stack([Xs/s,Rs],1)); fz=lambda x,r:Zs[kt.query(np.stack([np.asarray(x,float),np.asarray(r,float)],1),k=4)[1]].mean(1)
    I,O=loop(S['p']); cv_=.2; ox=S['off']; al=np.vstack([I,O]); al=al[al[:,0]<81]; al=np.vstack([al*[1,1]+[ox,0],al*[-1,1]+[ox,0]]); need=fz(al[:,0],al[:,1])+cv_*((al[:,0]-ox)*s)**2/.06; bx=np.linspace(-9,9,9)+ox; z0=max(np.percentile(need,93)+.0022,fz(bx,np.full(9,sum(S['br'])/2)).max()+.0008); Z=lambda x:z0-cv_*((np.asarray(x,float))*s)**2/.06
    V,Fc,C=[],[],[]; rng=np.random.default_rng(4); D=.0036
    def col(p):
        if n!='fratt': return np.array(S['col'],float)
        q=np.sin(p[0]*.31+1.7)*np.sin(p[1]*.47+.6)+.55*np.sin(p[0]*.83+p[1]*.6); return np.array(S['col'],float)+np.array([96,48,12])*float(sst(.45,1.15,q))
    def tube(A,B,close,sg,zf=Z,d=D): # ribbon between outline A (inner) and B (outer) with rounded front edges
        b=len(V); m=len(A)
        for a,o in zip(A,B):
            for w,dz in((0,-d),(0,-.0007),(.16,0),(.84,0),(1,-.0007),(1,-d)):
                p=a+(o-a)*w; V.append([(ox+sg*p[0])*s,(fy1-p[1])*s,float(zf(p[0]))+dz]); C.append(col(p))
        for i in range(m if close else m-1):
            for j in range(6):
                a0,a1=b+i*6+j,b+i*6+(j+1)%6; b0,b1=b+((i+1)%m)*6+j,b+((i+1)%m)*6+(j+1)%6; Fc.extend([[a0,b0,a1],[a1,b0,b1]])
    for sg in(1,-1):
        tube(I,O,True,sg); e,y0,y1=S['end']; xs=np.linspace(75.5,e,5); t=(xs-75.5)/(e-75.5); tube(np.stack([xs,y1+1.5*(1-t)],1),np.stack([xs,np.full(5,y0)],1),False,sg)
        # arm: hugs the side of the head back to the top of the ear
        tx,ty=S['tip']; N=12; zs=np.linspace(float(Z(e))-.001,zc-.012,N); b=len(V); h0=(y1-y0)*.42; ym=(y0+y1)/2-1
        for i,z in enumerate(zs):
            u=i/(N-1); r_=ym+(ty-ym)*u*.9; near=(abs(Rs-r_)<3)&(abs(Zs-z)<.006)&(Xs*sg>0); hx=np.percentile(abs(Xs[near]),92) if near.any() else 0; x=max((e-1.2+ox*sg)*s*(1-u)+(e+ox*sg)*s*u,hx+.0016); h=h0*(1-u*.35)*s; y=(fy1-r_)*s
            for dx,dy in((0,-h),(.0022,-h*.8),(.0022,h*.8),(0,h)): V.append([sg*(x+dx),y+dy,z]); C.append(np.array(S['col'],float) if n!='fratt' else col((z*900,r_)))
        for i in range(N-1):
            for j in range(4): a0,a1,b0,b1=b+i*4+j,b+i*4+(j+1)%4,b+(i+1)*4+j,b+(i+1)*4+(j+1)%4; Fc.extend([[a0,b0,a1],[a1,b0,b1]])
        q=b+(N-1)*4; Fc.extend([[b,b+1,b+2],[b,b+2,b+3],[q,q+1,q+2],[q,q+2,q+3]])
    bx=np.linspace(-15,15,13); ar=(bx/15)**2; b0,b1=S['br']; tube(np.stack([bx,b1+ar*2.5],1),np.stack([bx,b0+ar*1.2],1),False,1,lambda x:Z(x)+.0004)
    V=np.array(V); Fc=np.array(Fc); m=trimesh.Trimesh(V,Fc,process=False)
    # flat shading per face keeps the plastic edges crisp
    trimesh.repair.fix_normals(m,multibody=True); f=m.faces; vv=V[f].reshape(-1,3); nn=np.repeat(m.face_normals,3,0); k_=np.unique(np.round(vv,6),axis=0,return_inverse=True)[1].ravel(); acc=np.zeros((k_.max()+1,3)); np.add.at(acc,k_,nn*np.repeat(m.area_faces,3)[:,None]); sm=acc[k_]; sm/=np.linalg.norm(sm,axis=1)[:,None]+1e-12; nn=np.where(((sm*nn).sum(1)>.6)[:,None],sm,nn); print(' frames z',round(z0-zc,3),'tris',len(f)); return vv,nn,np.arange(len(vv)).reshape(-1,3),np.array(C)[f].reshape(-1,3)
