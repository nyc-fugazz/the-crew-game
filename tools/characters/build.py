import sys,os,json,struct,io,time,numpy as np,cv2,trimesh,xatlas,fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
from PIL import Image
import specs
OUT=sys.argv[1]; WHO=sys.argv[2:]
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# mouth: left corner, centre, right corner in front-picture pixels; chin y. tall = metres
L={'james':(834,377,865,378.5,895,381,446),'marco':(827,404,863,405,902,404,481),'minoli':(826,371,863,375,902,372,442),'romo':(824,415,867,429,908,415,498),'ian':(832,394,867,397.5,902,394,467),'fratt':(834,388,865,388,896,388,459),'wex':(827,389,865,392,902,388,459),'mick':(832,386,864,386.5,895,386,450)}
TALL={'james':1.83,'marco':1.80,'minoli':1.80,'romo':1.79,'ian':1.83,'fratt':1.83,'wex':1.81,'mick':1.84}
ALIGN={}
import glob
for q_ in glob.glob('g/align_*.json'): ALIGN.update(json.load(open(q_)))
# where features sit on the generated head -> where they are in the picture (rows, pixels); sideways nudge; spectacle half-widths
LM={'wex':(3,[(241,223),(305,295),(353.5,346.5),(364,361),(382,391),(436,459)],(67.5,87)),
'fratt':(4,[(224,210),(295,281),(339,337),(350,355),(383,388),(432,458)],(67.5,87)),
'ian':(3,[(232,221),(303,298),(318,315),(365,368),(381,396),(441,468)],None),
'mick':(-1,[(222,212),(297,281),(315,302),(362,355),(396,386),(446,452)],None),
'marco':(-1,[(222,206),(331,315),(379,374),(404,405),(466,479)],None),
'minoli':(-3,[(206,193),(286,287),(343,342),(367,373),(428,438)],None),
'romo':(-3,[(258,236),(337,320),(386,373),(392,386),(420,423),(488,496)],(69,92)),
'james':(3,[(215,205),(304,297),(348,352),(372,379),(427,443)],None)}
def img(n,v):
    i=cv2.cvtColor(cv2.imread(f'm/{n}-{v}.png',-1),cv2.COLOR_BGRA2RGBA)
    if n=='wex': # no real logos: tongue labels and the heel stripe
        if v=='front':
            for x0,x1 in((630,682),(1047,1100)):
                p=i[1968:2010,x0:x1,:3]; h=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); g=(h[...,0]>28)&(h[...,0]<48)&(h[...,1]>110); md=np.median(p[g],0); box=np.zeros(g.shape,np.uint8); ys,xs=np.nonzero(g); hull=cv2.convexHull(np.stack([xs,ys],1).astype(np.int32)); cv2.fillConvexPoly(box,hull,1); w=(box>0)&~g; w=cv2.dilate(w.astype(np.uint8),np.ones((3,3)))>0; p[w&(box>0)]=md
        else:
            for x0,x1 in((575,732),(996,1150)):
                p=i[2066:2116,x0:x1,:3]; h=cv2.cvtColor(p,cv2.COLOR_RGB2HSV); w=(h[...,1]<60)&(h[...,2]>95); w=cv2.dilate(w.astype(np.uint8),np.ones((5,5)))>0; g=(h[...,1]>110)&(h[...,2]>110); p[w&~g]=(44,43,43)
    return i
def bbox(a): ys,xs=np.nonzero(a[:,:,3]>128); return xs.min(),xs.max()+1,ys.min(),ys.max()+1
def submesh(m,keep): 
    q=trimesh.Trimesh(m.vertices,m.faces[keep],process=False); q.remove_unreferenced_vertices(); return q
def decim(m,n):
    if len(m.faces)<=n: return m
    v,f=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int64),target_count=n,agg=4); return trimesh.Trimesh(v,f,process=False)
def big(m,k=500):
    p=[q for q in m.split(only_watertight=False) if len(q.faces)>k]; return trimesh.util.concatenate(p) if p else m
def build(n,donor=False):
    t0=time.time(); F,Bk=img(n,'front'),img(n,'back'); fx0,fx1,fy0,fy1=bbox(F); bx0,bx1,by0,by1=bbox(Bk); H=TALL[n]; s=H/(fy1-fy0)
    ml=L[n]; cx=ml[2]; X=lambda px:(px-cx)*s; Y=lambda py:(fy1-py)*s
    body=trimesh.load(f'g/{n}.ply',process=False); e=body.bounds; k=H/np.ptp(e[:,1]); body.vertices=(body.vertices-[(e[0,0]+e[1,0])/2,e[0,1],0])*k+[X((fx0+fx1)/2),0,0]
    ex=np.ptp(e[:,0])*k/((fx1-fx0)*s)
    # bust crop used the same rules as in gen.py
    a=F[:,:,3]>128; ys,xs=np.nonzero(a); h=fy1-1-fy0; cut=int(fy0+h*.235); c0=int(np.median(xs[ys<fy0+h*.1])); r=int(h*.13); sub=a[fy0:cut,c0-r:c0+r]; yy,xx=np.nonzero(sub); ux0,ux1=xx.min()+c0-r,xx.max()+1+c0-r; uy0,uy1=yy.min()+fy0,yy.max()+1+fy0
    bust=trimesh.load(f'g/{n}_bust.ply',process=False); q=bust.bounds; kx=(ux1-ux0)*s/np.ptp(q[:,0]); ky=(uy1-uy0)*s/np.ptp(q[:,1]); 
    chin=Y(ml[6]); top=H; al=ALIGN[n]; rt=al['sx']; bv=bust.vertices; k_=al['k']; px_=al['x0']+(bv[:,0]-al['qx'])*k_*al['sx']+al['tx']; py_=al['y0']-(bv[:,1]-al['qy'])*k_*al['sy']+al['ty']; zz_=bv[:,2]*k_*(al['sx']+al['sy'])/2
    mk=(py_>ml[1]-150)&(py_<ml[1]); zf_,zr_=np.percentile(zz_[mk],99.5),np.percentile(zz_[mk],.5); zm=(zf_+zr_)/2; wz=sst(zm-25,zm+45,zz_)
    dx,pairs,gl=LM[n]; gy_=[fy0-60,fy0]+[q_[0] for q_ in pairs]+[pairs[-1][0]+62,pairs[-1][0]+200]; ty_=[fy0-60,fy0]+[q_[1] for q_ in pairs]+[pairs[-1][0]+62,pairs[-1][0]+200]
    from scipy.interpolate import PchipInterpolator as PI
    mid_=al['x0']+al['tx']; nx=px_-ml[2]; py2=py_+wz*(PI(gy_,ty_)(np.clip(py_,gy_[0],gy_[-1]))-np.clip(py_,gy_[0],gy_[-1])); nx=nx+dx*sst(zm+20,zm+90,zz_)*(1-sst(pairs[-1][0]-10,pairs[-1][0]+40,py_))
    glasses=n in specs.SP; gl=None
    if gl: # spectacles came out too narrow: widen them to the pictured frames
        g_,p_=gl; yb0,yb1=[q_[1] for q_ in pairs[1:3]]; bw_=sst(yb0-16,yb0-5,py2)*(1-sst(yb1+4,yb1+14,py2))*sst(zm-10,zm+40,zz_); f_=PI([0,g_,p_+34,200],[0,p_,p_+36,200]); nx=nx+bw_*(np.sign(nx)*f_(np.minimum(abs(nx),200))-nx)
    bust.vertices=np.stack([nx*s,(fy1-py2)*s,zz_*s],1)
    band=lambda m:m.vertices[(m.vertices[:,1]>chin+.09)&(m.vertices[:,1]<top-.05)&(abs(m.vertices[:,0])<.14)]
    zb,zk=band(body)[:,2],band(bust)[:,2]; dz=(np.percentile(zb,1)+np.percentile(zb,99)-np.percentile(zk,1)-np.percentile(zk,99))/2; bust.vertices[:,2]+=dz
    # line up necks in depth as well: average of both estimates
    nk=lambda m:np.median(m.vertices[(abs(m.vertices[:,1]-(chin-.03))<.012)&(abs(m.vertices[:,0])<.05)][:,2]); dn=nk(body)-nk(bust); dn=0. if not np.isfinite(dn) else float(np.clip(dn,-.05,.05)); yb=bust.vertices[:,1]; bust.vertices[:,2]+=dn*.55+dn*.45*(1-sst(chin-.05,chin+.05,yb)); zz=band(bust); hw=np.percentile(abs(zz[:,0]),99.8)+.014; zf,zr=zz[:,2].max(),zz[:,2].min(); zc=(zf+zr)/2; hd=(zf-zr)/2+.02
    if donor: return bust.vertices,s,fy1,zc
    GX={}
    if glasses:
        bust,surf=specs.clean(n,bust,s,fy1,zc,build('james',True)); g_=specs.frames(n,s,fy1,zc,surf); GX=dict(gv=g_[0],gn=g_[1],gf=g_[2],gc=g_[3])
        if os.environ.get('SPECS_ONLY'): o_=dict(np.load(f'g/{n}.npz')); o_.update(GX); np.savez(f'g/{n}.npz',**o_); return
        F=specs.unpaint(n,F,cx); cv2.imwrite(f'g/{n}-bare.png',cv2.cvtColor(F[200:480,cx-160:cx+160,:3],cv2.COLOR_RGB2BGR))
    yc=chin-.022
    def fun(p):
        c=.60+.40*sst(chin-.02,chin+.055,p[:,1]); dz_=p[:,2]-zc; return np.minimum(p[:,1]-yc,(1-np.sqrt((p[:,0]/(hw*c))**2+(dz_/(hd*np.where(dz_>0,1.,c)))**2))*.1)
    head=big(submesh(bust,fun(bust.triangles_center)>-.006),2000); bc=body.triangles_center; bh=band(body); bw=np.percentile(abs(bh[:,0]),99.8)+.02; br=bh[:,2].min()-.012; keep=fun(bc)<-.001; keep&=~((bc[:,1]>chin+.02)&(abs(bc[:,0])<bw)&(bc[:,2]>zc)); keep&=~((bc[:,1]>chin+.10)&(abs(bc[:,0])<bw)&(bc[:,2]>br)); near_=cKDTree(head.vertices).query(bc,distance_upper_bound=.013)[0]<.013; keep|=(bc[:,1]<chin-.004)&~near_&(fun(bc)<.03)&(abs(bc[:,0])>.045); hi=big(submesh(body,keep),400)
    hires=trimesh.util.concatenate([hi,head]); HN=hires.vertex_normals.copy(); ht=cKDTree(hires.vertices)
    lo_h=decim(head,13500); lo_b=decim(hi,17000 if n in('fratt','mick') else 14500)
    hv_=lo_h.vertices.copy(); fv=fun(hv_); tt=1-sst(-.002,.026,fv); mv=np.nonzero(tt>0)[0]; bt=cKDTree(body.vertices); dd_,jj_=bt.query(hv_[mv],k=3); far=np.clip(1-(dd_.mean(1)-.012)/.014,0,1); hv_[mv]+=(body.vertices[jj_].mean(1)-hv_[mv])*(tt[mv]*far)[:,None]+body.vertex_normals[jj_[:,0]]*(.0016*far*tt[mv])[:,None]; lo_h=trimesh.Trimesh(hv_,lo_h.faces,process=False)
    print(n,'aspect',round(ex,3),'bust width fix',round(rt,3),'dz',round(dz,3),'neck',round(nk(body),3),round(nk(bust),3),'head z',round(zr,3),round(zf,3),'tris',len(lo_h.faces),len(lo_b.faces),round(time.time()-t0,1),flush=True)
    # ---- mouth: split the head along the lip line so the jaw can open
    ly=np.poly1d(np.polyfit([X(ml[0]),0,X(ml[4])],[Y(ml[1]),Y(ml[3]),Y(ml[5])],2)); xl,xr=X(ml[0])+.001,X(ml[4])-.001; V=[*lo_h.vertices]; fc=lo_h.faces; P=lo_h.vertices; g=P[:,1]-ly(np.clip(P[:,0],xl-.02,xr+.02)); mz=lo_h.vertices[(abs(P[:,1]-Y(ml[3]))<.01)&(abs(P[:,0])<.02)][:,2].max(); g[abs(g)<4e-4]=4e-4
    cutp={}; 
    def mid(i,j):
        key=(min(i,j),max(i,j))
        if key in cutp: return cutp[key]
        a,b=key; t=g[a]/(g[a]-g[b]); p=P[a]+(P[b]-P[a])*t
        if xl<p[0]<xr and p[2]>mz-.05: V.append(p); V.append(p.copy()); cutp[key]=(len(V)-2,len(V)-1)
        else: cutp[key]=None
        return cutp[key]
    near=((g[fc]>0).any(1)&(g[fc]<0).any(1)&(P[fc][:,:,2].max(1)>mz-.05)&(abs(P[fc][:,:,0]).min(1)<.05)); nf=[*fc[~near]]; lowset=set()
    for tr in fc[near]:
        up=[i for i in tr if g[i]>0]; solo=[i for i in tr if (g[i]>0)==(len(up)==1)][0]; k0=list(tr).index(solo); a,b,c=tr[k0],tr[(k0+1)%3],tr[(k0+2)%3]; m1,m2=mid(a,b),mid(a,c); u=0 if g[a]>0 else 1; o=1-u
        if m1 and m2: nf+=[[a,m1[u],m2[u]],[m1[o],b,c],[m1[o],c,m2[o]]]; lowset|={m1[1],m2[1]}
        elif m1: nf+=[[a,m1[u],c],[m1[o],b,c]]; lowset.add(m1[1])
        elif m2: nf+=[[a,b,m2[u]],[m2[o],b,c]]; lowset.add(m2[1])
        else: nf.append(tr)
    V=np.array(V); nf=np.array([list(map(int,t)) for t in nf]); nh=len(V); below=np.zeros(nh,bool); below[:len(P)]=g<0; below[list(lowset)]=True
    vv=np.vstack([V,lo_b.vertices]); ff=np.vstack([nf,lo_b.faces+nh]); isH=np.zeros(len(vv),bool); isH[:nh]=True; bl=np.zeros(len(vv),bool); bl[:nh]=below
    d,ii=ht.query(vv,k=6); N=HN[ii].mean(1); N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    fnn=np.cross(vv[ff[:,1]]-vv[ff[:,0]],vv[ff[:,2]]-vv[ff[:,0]]); vn=np.zeros_like(vv); [np.add.at(vn,ff[:,q],fnn) for q in range(3)]; vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12; bad=(N*vn).sum(1)<.3; N[bad]=vn[bad]
    # ---- unwrap: head gets extra texture space, the face most of all
    uvs=vv.copy(); gain=np.where(isH,1.75,1.0); at=xatlas.Atlas(); part=[(ff[:len(nf)],2.05),(ff[len(nf):],1.0)]
    for fcs,sc in part: u,inv=np.unique(fcs,return_inverse=True); at.add_mesh((vv[u]*sc).astype(np.float32),inv.reshape(-1,3).astype(np.uint32),N[u].astype(np.float32))
    co=xatlas.ChartOptions(); co.max_iterations=2; co.normal_deviation_weight=1.2; po=xatlas.PackOptions(); po.resolution=2048; po.padding=3; po.bilinear=True; po.bruteForce=False; at.generate(co,po)
    VM,FF,UV=[],[],[]; off=0
    for i,(fcs,_) in enumerate(part): vm,fi,uv=at[i]; u=np.unique(fcs); VM.append(u[vm]); FF.append(fi.astype(np.int64)+off); UV.append(uv); off+=len(vm)
    VM=np.concatenate(VM); FF=np.vstack(FF); UV=np.vstack(UV); 
    if UV.max()>1.01: UV=UV/np.array([at.width,at.height])
    print(' atlas',at.width,at.height,'charts',at.chart_count,'util',round(float(at.utilization),2),round(time.time()-t0,1),flush=True)
    # ---- bake
    S=2048; T=np.full((S,S),-1,np.int32); PX=UV[FF]*[S,S]
    for i in range(len(FF)): cv2.fillConvexPoly(T,np.round(PX[i]*16-8).astype(np.int32),i,shift=4)
    ty,tx=np.nonzero(T>=0); tf=T[ty,tx]; p=np.stack([tx+.5,ty+.5],1); A,B,C=PX[tf,0],PX[tf,1],PX[tf,2]; den=(B[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(B[:,1]-A[:,1]); den=np.where(abs(den)<1e-9,1e-9,den); w1=((p[:,0]-A[:,0])*(C[:,1]-A[:,1])-(C[:,0]-A[:,0])*(p[:,1]-A[:,1]))/den; w2=((B[:,0]-A[:,0])*(p[:,1]-A[:,1])-(p[:,0]-A[:,0])*(B[:,1]-A[:,1]))/den; w1=np.clip(w1,-.2,1.2); w2=np.clip(w2,-.2,1.2); W=np.stack([1-w1-w2,w1,w2],1)
    G=VM[FF[tf]]; pos=(vv[G]*W[:,:,None]).sum(1); nor=(N[G]*W[:,:,None]).sum(1); nor/=np.linalg.norm(nor,axis=1)[:,None]+1e-9; tH=isH[G[:,0]]
    # high-res normals for deciding which picture sees the texel
    _,j=ht.query(pos,k=4); nh2=HN[j].mean(1); nor=nor*.4+nh2/(np.linalg.norm(nh2,axis=1)[:,None]+1e-9)*.6; nor/=np.linalg.norm(nor,axis=1)[:,None]+1e-9
    R=.004; gx=lambda x:np.clip(((x+.9)/R).astype(int),0,449); gy=lambda y:np.clip((y/R).astype(int),0,479); hv=hires.vertices; Zf=np.full((480,450),-9.); np.maximum.at(Zf,(gy(hv[:,1]),gx(hv[:,0])),hv[:,2]); Zb=np.full((480,450),9.); np.minimum.at(Zb,(gy(hv[:,1]),gx(hv[:,0])),hv[:,2])
    vf=pos[:,2]>Zf[gy(pos[:,1]),gx(pos[:,0])]-.016; vb=pos[:,2]<Zb[gy(pos[:,1]),gx(pos[:,0])]+.016
    def samp(I,px,py):
        a=I[:,:,3]; er=cv2.erode((a>215).astype(np.uint8),np.ones((7,7)))>0; _,ix=distance_transform_edt(~er,return_indices=True); c=I[ix[0],ix[1],:3].astype(np.float32); ins=distance_transform_edt(er).astype(np.float32); m=lambda J:cv2.remap(J,px.astype(np.float32).reshape(-1,1024) if len(px)%1024==0 else np.pad(px,(0,1024-len(px)%1024)).astype(np.float32).reshape(-1,1024),np.pad(py,(0,(1024-len(py)%1024)%1024)).astype(np.float32).reshape(-1,1024),cv2.INTER_CUBIC if J.ndim==3 else cv2.INTER_LINEAR).reshape(-1,*J.shape[2:])[:len(px)]; return m(c),m(ins)
    cf,insf=samp(F,pos[:,0]/s+cx-.5,fy1-pos[:,1]/s-.5); sb=(by1-by0)/H; bcx=(bx0+bx1)/2; fcx=X((fx0+fx1)/2); cb,insb=samp(Bk,bcx-(pos[:,0]-fcx)*sb-.5,by1-pos[:,1]*sb-.5)
    nz=nor[:,2]; wf=sst(.10,.32,nz)*vf*np.clip(insf/3+.1,0,1); wb=sst(.10,.32,-nz)*vb*np.clip(insb/3+.1,0,1); raw=(cf*wf[:,None]+cb*wb[:,None])/np.maximum(wf+wb,1e-6)[:,None]; seen=np.clip(wf+wb,0,1); col=raw.copy(); az=abs(nz)
    band_=np.zeros(len(pos),bool); pyy=fy1-pos[:,1]/s; pxx=pos[:,0]/s
    if gl: # clean skin behind the frames: paint the frames out of a copy of the picture and use that for the face underneath
        hid=tH&~vf&(nz>.15)&(pyy>pairs[1][1]-14)&(pyy<pairs[2][1]+12)&(abs(pos[:,0])<(gl[1]+4)*s)&(pos[:,2]>zc+.03)
        fm=np.zeros(F.shape[:2],np.uint8); fm[np.clip(pyy[hid].astype(int),0,F.shape[0]-1),np.clip((pxx[hid]+cx).astype(int),0,F.shape[1]-1)]=255; fm=cv2.dilate(fm,np.ones((4,4))); y0_,y1_,x0_,x1_=int(pairs[1][1]-40),int(pairs[2][1]+40),int(cx-140),int(cx+140); F2=F.copy(); F2[y0_:y1_,x0_:x1_,:3]=cv2.inpaint(F[y0_:y1_,x0_:x1_,:3].copy(),fm[y0_:y1_,x0_:x1_],5,cv2.INPAINT_TELEA); c2,_=samp(F2,pxx[hid]+cx-.5,pyy[hid]-.5); raw[hid]=c2; seen[hid]=1; col=raw.copy()
    if gl: band_=tH&(pyy>pairs[1][1]-14)&(pyy<pairs[2][1]+12)&(pos[:,2]>zc)
    good=(az>np.where(tH,.76,.88))&(seen>.95)&~band_; rng=np.random.default_rng(1); lum=lambda c:c@np.array([.3,.59,.11],np.float32)
    # soft colours change slowly, so work them out once per 2x2 block of texels
    blk=(ty//2).astype(np.int64)*2048+tx//2; _,rep,inv_=np.unique(blk,return_index=True,return_inverse=True); inv_=inv_.ravel(); isrep=np.zeros(len(pos),bool); isrep[rep]=True
    shl=~tH&(pos[:,1]>chin-.19)&(abs(pos[:,0])>.082)&(nor[:,1]>.25) # tops of shoulders never borrow from the neck
    grp=np.where(tH,0,np.where(shl,2,1)); srcok=[tH,~tH,~tH&(abs(pos[:,0])>.095)]
    # picture edges glow with coloured studio light: swap that for matching colours found nearby on surfaces that faced the camera
    M_=np.zeros((len(pos),3),np.float32)
    for gi_ in(0,1,2):
        g2=rng.permutation(np.nonzero(good&srcok[gi_])[0])[:(14000 if gi_==0 else 9000)]; n2=np.nonzero(isrep&(grp==gi_))[0]
        if not len(n2) or len(g2)<60: continue
        kt=cKDTree(pos[g2]); gc=raw[g2].astype(np.float32); gll=lum(gc)
        for q0 in range(0,len(n2),120000):
            m2=n2[q0:q0+120000]; dd,jj=kt.query(pos[m2],k=48,workers=4); cc=gc[jj]; r_=raw[m2].astype(np.float32); dl=(gll[jj]-(lum(r_)-(30 if gi_==0 else 60)*(1-az[m2]))[:,None])/15; ch=(cc-gll[jj][...,None])-(r_-lum(r_)[:,None])[:,None]; ww=(np.exp(-dl**2*.5)+3e-3)*np.exp(-(ch**2).sum(2)/5000)/(dd+(.012 if gi_==0 else .04))**2; ww/=ww.sum(1)[:,None]; M_[m2]=(cc*ww[...,None]).sum(1)
    best_=M_[rep][inv_]; t_=((1-sst(.48,.80,az))*(seen>.03)*np.where(band_&(nz>.22)&(abs(pos[:,0])<(gl[1]+5)*s if gl else False),0,1))[:,None]; hf=lum(raw)-lum(best_); col=raw*(1-t_)+t_*(best_+np.clip(hf*.25,-14,8)[:,None])
    # places neither picture saw: carry on from the closest cleaned colours, front and back meeting softly
    out=col.copy(); need=seen<.95; Q_=np.zeros((len(pos),3),np.float32)
    for gi_ in(0,1,2):
        n2=np.nonzero(isrep&(grp==gi_))[0]; acc_=np.zeros((len(n2),3)); wsum=np.zeros(len(n2))
        for sg in(1,-1):
            g3=np.nonzero((seen>.95)&srcok[gi_]&(nz*sg>.2)&~band_)[0]; g3=rng.permutation(g3)[:110000]
            if len(g3)<50: continue
            kt=cKDTree(np.hstack([pos[g3],nor[g3]*.010])); dd,jj=kt.query(np.hstack([pos[n2],nor[n2]*.010]),k=14,workers=4); ww=1/(dd+.003)**2; c_=(col[g3][jj]*ww[:,:,None]).sum(1)/ww.sum(1)[:,None]; side=1/(dd[:,0]+.006)**2.5*(1.05+sg*nz[n2])**2
            if gi_==0: # behind the ears belongs to the back picture
                fr_=sst(zc-.05,zc-.005,pos[n2][:,2]); side=side*(fr_ if sg>0 else 1-fr_)+1e-9
            acc_+=c_*side[:,None]; wsum+=side
        Q_[n2]=acc_/np.maximum(wsum,1e-12)[:,None]
    w_=seen[:,None]; out=np.where(need[:,None],col*w_+Q_[rep][inv_]*(1-w_),col); col=out
    # sides of the head: lamp glare becomes skin, and above the ears it is hair
    fc_=tH&good&(nz>0); Lh=lum(col); fl_=col[fc_]; Lf=Lh[fc_]; py_f=pyy[fc_]; skin=np.median(fl_[(py_f>pairs[1][1]+25)&(py_f<ml[1]-20)&(Lf>np.percentile(Lf,45))],0); hh=tH&good&(((nz>0)&(pyy<pairs[0][1]-12))|((nz<0)&(pyy<pairs[1][1]))); hair=np.median(col[hh],0); Ls,Lr=lum(skin),lum(hair); thr=(Ls*.5+Lr*.5); isk=sst(thr-12,thr+18,Lh)*tH*(1-sst(.5,.78,az)); tone=skin[None]*(np.clip(.80+(Lh-Ls)/Ls*.35,.62,.98))[:,None]; col=col+(tone-col)*(isk*.9)[:,None]
    ab_=sst(6,-10,pyy-(pairs[1][1]+8))*(1-sst(zc+.012,zc+.034,pos[:,2]))*(1-sst(.55,.8,az))*tH*sst(thr-25,thr+5,lum(col)); col=col+((hair[None]*(1+(lum(col)-Ls)[:,None]/255*.5))-col)*(ab_*.95)[:,None]; blu=tH*(1-sst(.5,.8,az))*(1-sst(thr-20,thr,lum(col))); L2=lum(col); col=col+((hair/max(Lr,1))[None]*(Lr+(L2-Lr)*.7)[:,None]-col)*(blu*.75)[:,None]
    # ears glow red in the pictures: calm that down on the sides
    ex=np.clip(col[:,0]-col[:,1]-58,0,None)*tH*(1-sst(.6,.8,az)); col=col+np.stack([-ex*.45,ex*.4,ex*.45],1)
    DK={'romo':(1.07,(47,46,57)),'minoli':(.985,(60,62,71)),'fratt':(1.09,(84,101,131))}
    if n in DK: # dark sleeves lit blue and orange by the studio lamps
        yc_,b_=DK[n]; sl=(~tH)*(abs(pos[:,0])>.17)*sst(yc_-.004,yc_+.008,pos[:,1])*(1-sst(chin-.09,chin-.05,pos[:,1]))*(1-sst(.62,.86,az)); L_=lum(col); col=col+(np.array([b_])*(.86+np.clip(L_-60,-40,110)/255)[:,None]-col)*(sl*.92)[:,None]
    if n=='wex': # his black tee and dark jeans caught blue and orange lamps
        L_=lum(col); dk=(~tH)*(1-sst(105,150,L_))*(1-sst(.7,.9,az))*(pos[:,1]>.16)*(col.max(1)-col.min(1)<95)*~((abs(pos[:,0])>.25)&(pos[:,1]<1.17)); base=np.where(pos[:,1][:,None]>1.0,np.array([[52,52,53]]),np.array([[44,47,58]])); col=col+((base+(L_-50)[:,None]*.22)-col)*(dk*.9)[:,None]
    if gl: # spectacle arms running back to the ears
        frd=np.percentile(raw[band_&(seen>.95)],4,axis=0); ax_=abs(pxx)
        cheek=(band_*sst(gl[1]-3,gl[1]+1,ax_)*sst(pairs[1][1]+1,pairs[1][1]+7,pyy)*sst(zc-.002,zc+.012,pos[:,2]))[:,None]; sh_=np.clip(.80+(lum(col)-Ls)/Ls*.12,.70,.90)[:,None]; col=col+(skin[None]*sh_-col)*cheek*.92
        side_=(band_*(1-sst(.38,.52,az))*sst(zf-.044,zf-.036,pos[:,2])*sst(gl[1]*.36,gl[1]*.42,ax_)*(1-sst(gl[1]+4,gl[1]+8,ax_))*(1-sst(pairs[2][1]-4,pairs[2][1]-1,pyy)))[:,None]; col=col+(frd*1.25-col)*side_*.85
        hy=pairs[1][1]+11; arm_=(1-sst(2.6,4.2,abs(pyy-hy-(zf-pos[:,2])*18)))*sst(.45,.62,abs(nor[:,0]))*sst(zc-.012,zc-.002,pos[:,2])*tH; dark=np.percentile(raw[band_&(seen>.95)],4,axis=0); col=col*(1-arm_[:,None])+dark*arm_[:,None]
    # gentle hollow darkening so ears, collars and hair keep depth from the side
    tex=np.zeros((S,S,3),np.float32); tex[ty,tx]=col; msk=T>=0; _,ix=distance_transform_edt(~msk,return_indices=True); tex=tex[ix[0],ix[1]]; Tx=np.clip(tex,0,255).astype(np.uint8)
    np.savez(f'g/{n}.npz',v=vv[VM],n=N[VM],uv=UV,f=FF,isH=isH[VM],below=bl[VM],tex=Tx,s=s,cx=cx,fy1=fy1,H=H,mouth=np.array([X(ml[0]),Y(ml[1]),0,Y(ml[3]),X(ml[4]),Y(ml[5]),chin,mz]),head=np.array([zr,zf,zc,hw]),**GX); print(' baked',round(time.time()-t0,1),flush=True)
for n in WHO: build(n)
