import sys,os,json,struct,io,numpy as np,cv2
from PIL import Image
OUT=sys.argv[1]; WHO=sys.argv[2:]; os.makedirs(OUT,exist_ok=True)
sst=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x)-a)/(b-a),0,1))
NAMES=['Hips','Spine','Chest','Neck','Head','Jaw']+[s+b for s in('Left','Right') for b in('Shoulder','Arm','ForeArm','Hand','Index1','Index2','Fingers1','Fingers2','Thumb','UpLeg','Leg','Foot','Toe')]
PAR={'Hips':None,'Spine':'Hips','Chest':'Spine','Neck':'Chest','Head':'Neck','Jaw':'Head'}
for s in('Left','Right'): PAR.update({s+'Shoulder':'Chest',s+'Arm':s+'Shoulder',s+'ForeArm':s+'Arm',s+'Hand':s+'ForeArm',s+'Index1':s+'Hand',s+'Index2':s+'Index1',s+'Fingers1':s+'Hand',s+'Fingers2':s+'Fingers1',s+'Thumb':s+'Hand',s+'UpLeg':'Hips',s+'Leg':s+'UpLeg',s+'Foot':s+'Leg',s+'Toe':s+'Foot'})
ID={n:i for i,n in enumerate(NAMES)}
def rot(a,b): # rotation taking unit a to unit b
    v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
un=lambda v:v/np.linalg.norm(v)
def rig(n):
    d=np.load(f'g/{n}.npz'); v,N,uv,f,isH,below,tex,H=[d[k] for k in('v','n','uv','f','isH','below','tex','H')]; H=float(H); m=d['mouth']; hz=d['head']; chin=m[6]; S=H/1.80; J={}
    mask=cv2.imread(f'm/{n}-front.png',-1)[:,:,3]>128; s,cx,fy1=float(d['s']),float(d['cx']),float(d['fy1']); at=lambda x,y:mask[np.clip(int(round(fy1-y/s)),0,mask.shape[0]-1),np.clip(int(round(cx+x/s)),0,mask.shape[1]-1)]
    zmid=lambda x,y,r=.03:(lambda q:(np.percentile(q,3)+np.percentile(q,97))/2 if len(q)>5 else 0.)(v[(abs(v[:,0]-x)<r)&(abs(v[:,1]-y)<r)][:,2])
    bodyx=0.0
    J['Hips']=[0,.965*S,zmid(0,.965*S,.05)]; J['Spine']=[0,1.07*S,zmid(0,1.07*S,.05)]; J['Chest']=[0,1.24*S,zmid(0,1.24*S,.05)]
    zn=(hz[0]+hz[1])/2-.02; J['Neck']=[0,chin-.055,zn-.01]; J['Head']=[0,chin+.025,zn]; J['Jaw']=[0,m[3]+.038,zn+.018]
    seg={}
    for sd,k in(('Left',1),('Right',-1)):
        sh=np.array([.182*S,1.415*S]); mk=[(x,y) for y in np.arange(.55,1.35,.006) for x in np.arange(.30,.80,.006) if at(k*x,y)]; mk=np.array(mk); q=mk[(mk[:,0]>.36)]; tip=q[np.argmax((q[:,0]-sh[0])*.62+(sh[1]-q[:,1])*.78-(q[:,0]<.40)*9)]
        L=np.linalg.norm(tip-sh); u=(tip-sh)/L; pr=np.array([u[1],-u[0]]) if u[1]>0 else np.array([-u[1],u[0]])
        def cen(t,w=.10):
            c=sh+u*L*t; hit=[o for o in np.arange(-w,w,.003) if at(k*(c+pr*o)[0],(c+pr*o)[1])]; hit=np.array(hit) if hit else np.zeros(1); i0=np.argmin(abs(hit)); lo=hi=i0
            while lo>0 and hit[lo]-hit[lo-1]<.007: lo-=1
            while hi<len(hit)-1 and hit[hi+1]-hit[hi]<.007: hi+=1
            return c+pr*(hit[lo]+hit[hi])/2,(hit[hi]-hit[lo])
        ts=np.linspace(.60,.84,25); w=[cen(t)[1] for t in ts]
        el=cen(.415)[0]; wr=cen(.735)[0]; p3=lambda p,r=.022:np.array([k*p[0],p[1],zmid(k*p[0],p[1],r)])
        A,E,W=np.array([k*sh[0],sh[1],zmid(k*sh[0],sh[1]-.02,.03)]),p3(el),p3(wr); J[sd+'Shoulder']=[k*.05*S,1.44*S,A[2]]; J[sd+'Arm']=A; J[sd+'ForeArm']=E; J[sd+'Hand']=W
        # hand frame from its own vertices
        hv=(v[:,0]*k>W[0]*k-.05)&(((v-W)@un(W-E))>-.0)&(np.linalg.norm(v-W,axis=1)<.24); hp=v[hv]; a1=un(np.array([k*tip[0],tip[1],np.median(hp[:,2])])-W); lp=(hp-W)@a1; LH=np.percentile(lp,99.5); far=hp[lp>LH*.62]; zlo,zhi=np.percentile(far[:,2],2),np.percentile(far[:,2],98)
        thumbdir=un(np.array([-k*abs(a1[1]),-abs(a1[0]),0.])); off=(hp-W)@thumbdir # toward the body
        kn=W+a1*LH*.47; zi=zhi-(zhi-zlo)*.125; zf=zlo+(zhi-zlo)*.40; mid=lambda t,z0:(lambda r:np.array([r[:,0].mean(),r[:,1].mean(),z0]) if len(r)>3 else W+a1*LH*t)(hp[(abs(lp-LH*t)<LH*.06)&(abs(hp[:,2]-z0)<.018)&(off<.055)])
        J[sd+'Index1']=mid(.47,zi); J[sd+'Index2']=mid(.72,zi); J[sd+'Fingers1']=mid(.47,zf); J[sd+'Fingers2']=mid(.74,zf); J[sd+'Thumb']=W+a1*LH*.17+thumbdir*.022+[0,0,.022]
        seg[sd]=dict(W=W,E=E,A=A,a1=a1,LH=LH,td=thumbdir,zlo=zlo,zhi=zhi,k=k,tip=tip,u=u,L=L)
        # legs
        leg=lambda y:(lambda xs:(xs.min()+xs.max())/2 if len(xs) else .1)(np.array([x for x in np.arange(.005,.30,.004) if at(k*x,y)]));
        hx=.092*S; ky,ay=.505*S,.098*S; kx_,ax_=leg(ky),leg(ay+.03); J[sd+'UpLeg']=[k*hx,.925*S,zmid(k*hx,.86*S,.04)]; J[sd+'Leg']=[k*kx_,ky,zmid(k*kx_,ky)]; back=v[(abs(v[:,0]-k*ax_)<.03)&(abs(v[:,1]-ay-.02)<.02)][:,2]; J[sd+'Foot']=[k*ax_,ay,np.percentile(back,2)+.045]; ft=v[(v[:,0]*k>.02)&(v[:,1]<.05)]; J[sd+'Toe']=[k*(ax_+.012),.035,np.percentile(ft[:,2],99)-.085]
    J={k_:np.array(p,float) for k_,p in J.items()}
    # ---- weights
    W=np.zeros((len(v),len(NAMES))); x,y,z=v.T; add=lambda n_,w:W.__setitem__((slice(None),ID[n_]),W[:,ID[n_]]+w)
    sp=sst(J['Spine'][1]-.05,J['Spine'][1]+.06,y); ch=sst(J['Chest'][1]-.07,J['Chest'][1]+.07,y); nk=sst(J['Neck'][1]-.035,J['Neck'][1]+.03,y)*(abs(x)<.13); hd=np.where(isH,sst(J['Head'][1]-.05,J['Head'][1]+.015,y+np.clip(z-J['Head'][2],-.02,.09)*.45),0)
    rest=np.ones(len(v)); armw={}
    for sd in('Left','Right'):
        g=seg[sd]; k=g['k']; A,E,Wr=g['A'],g['E'],g['W']; p=v; ua=un(E-A); uf=un(Wr-E); ta=(p-A)@ua; tf=(p-E)@uf; th=(p-Wr)@g['a1']; LA=np.linalg.norm(E-A)
        da=np.linalg.norm(p-A-np.clip(ta,0,LA)[:,None]*ua,axis=1); df=np.linalg.norm(p-E-np.maximum(tf,0)[:,None]*uf,axis=1); near=np.minimum(da,df)
        # the arm starts past a tilted line through the shoulder; below the armpit only things close to the arm count
        side=x*k-A[0]*k; arm=sst(-.035,.055,side*.86+(A[1]-y)*-.10+np.clip(ta,-.1,.1)*.35); arm=arm*np.where(ta>.10,1-sst(.088,.125,near),1)*(~isH)*(x*k>.1)*np.where((y<1.02*S)&(tf<.0),0,1)
        if n=='fratt' and k>0: arm=arm*np.where((x<.44)&(y<.92*S)&(near>.055),0,1)
        fo=sst(-.045,.045,tf)*(ta>LA*.5); ha=sst(-.028,.022,th)*(tf>0); arm=np.where((ha>0)&(near<.14)&(x*k>.3),1,arm); LH=g['LH']; off=(p-Wr)@g['td']; wide=g['zhi']-g['zlo']
        thumb=sst(.012,.034,off-.004)*sst(LH*.10,LH*.28,th)*(1-sst(LH*.62,LH*.78,th))*sst(g['zlo']+wide*.38,g['zlo']+wide*.6,z); thumb=np.where((off>.03)&(th>LH*.22)&(th<LH*.72)&(z>g['zlo']+wide*.45),1,thumb)*ha
        f1=sst(LH*.40,LH*.53,th)*(1-thumb); f2=sst(LH*.66,LH*.79,th); ix=sst(g['zhi']-wide*.30,g['zhi']-wide*.22,z)
        base=arm; add(sd+'Arm',base*(1-fo)); add(sd+'ForeArm',base*fo*(1-ha)); hb=base*fo*ha; add(sd+'Hand',hb*(1-thumb)*(1-f1)); add(sd+'Thumb',hb*thumb)
        for nm,q in(('Index',ix),('Fingers',1-ix)): add(sd+nm+'1',hb*f1*q*(1-f2)); add(sd+nm+'2',hb*f1*q*f2)
        cl=sst(.05,.16,x*k)*sst(1.30*S,1.42*S,y)*.5*(~isH); armw[sd]=arm; add(sd+'Shoulder',(1-arm)*cl); rest=rest*(1-arm)*(1-cl) if sd=='Left' else rest*(1-arm)*(1-cl)
    lg=1-sst(.80*S,.985*S,y); hang=np.zeros(len(v))
    # skirts, bags and tool belts hang off the hips instead of bending with the knees
    for sd,k in(('Left',1),('Right',-1)):
        U,Kn,Ft=J[sd+'UpLeg'],J[sd+'Leg'],J[sd+'Foot']; mine=sst(-.035,.035,x*k) if True else 0; mine=np.where(y<.76*S,(x*k>0)*1.,mine); axis=np.where(y>Kn[1],U[0]+(Kn[0]-U[0])*np.clip((U[1]-y)/(U[1]-Kn[1]),0,1),Kn[0]); dist=abs(x-axis); h=sst(.115,.15,dist)*(y>.5*S) if n in('fratt','mick') else 0*x; hang=np.maximum(hang,h*mine)
        kn=1-sst(Kn[1]-.06,Kn[1]+.06,y); an=1-sst(Ft[1]-.01,Ft[1]+.055,y); to=sst(J[sd+'Toe'][2]-.035,J[sd+'Toe'][2]+.03,z)*an; w=rest*lg*mine*(1-h); low=(1-hd)*(1-nk); add(sd+'UpLeg',w*(1-kn)); add(sd+'Leg',w*kn*(1-an)); add(sd+'Foot',w*an*(1-to)); add(sd+'Toe',w*to)
    add('Hips',rest*(lg*hang+(1-lg)*(1-sp))); up=rest*(1-lg)*sp; add('Spine',up*(1-ch)); up=up*ch; add('Chest',up*(1-nk)*(1-hd)); add('Neck',up*nk*(1-hd))
    # jaw: hard split along the lips, soft everywhere else
    my=m[3]; half=(m[4]-m[0])/2; fr=sst(J['Jaw'][2]-.005,J['Jaw'][2]+.05,z); lip=np.abs(x)/half; yq=y-(my+((m[1]+m[5])/2-my)*np.minimum(lip,1.3)**2); op=np.sqrt(np.clip(1-lip**2,0,1))
    dn_=np.where((lip<1)&(np.abs(yq)<.004),below,yq<0); lo_=.45+.55*op; up_=.45*(1-op); jw=np.where(dn_,lo_+(1-lo_)*sst(0,.03,-yq),up_*(1-sst(0,.018,yq))); jw=jw*fr*isH*sst(chin-.05,chin-.004,y+.02)
    head=up*hd; add('Jaw',head*jw); add('Head',head*(1-jw)); W=np.clip(W,0,None); W/=W.sum(1)[:,None]+1e-9
    # soften everything but the lips and fingers over the surface
    key=np.unique(np.round(v,5),axis=0,return_inverse=True)[1].ravel(); nk_=key.max()+1; e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); ka,kb=key[e[:,0]],key[e[:,1]]
    lockj=(W[:,ID['Jaw']]>0)|((np.abs(y-my)<.035)&isH); fing=np.zeros(len(v),bool)
    for sd in('Left','Right'): fing|=((v-seg[sd]['W'])@seg[sd]['a1']>.02)&(x*seg[sd]['k']>.3)
    lockv=np.zeros(nk_,bool); np.logical_or.at(lockv,key,lockj|fing)
    from scipy.sparse import coo_matrix,diags
    Ad=coo_matrix((np.ones(len(ka)*2),(np.r_[ka,kb],np.r_[kb,ka])),shape=(nk_,nk_)).tocsr(); Ad.data[:]=1; Dg=diags(1/np.maximum(np.asarray(Ad.sum(1)).ravel(),1)); Wk=np.zeros((nk_,W.shape[1])); cn=np.bincount(key,minlength=nk_); np.add.at(Wk,key,W); Wk/=cn[:,None]
    for _ in range(7): Wn=Dg@(Ad@Wk); Wk=np.where(lockv[:,None],Wk,.4*Wk+.6*Wn)
    W=np.where(lockj[:,None],W,Wk[key])
    # cut webs of skin that join an arm to the body or bag further down than the armpit
    for sd in('Left','Right'):
        aw=W[:,[ID[sd+q] for q in('Arm','ForeArm','Hand','Index1','Index2','Fingers1','Fingers2','Thumb')]].sum(1); fa=aw[f]; k=seg[sd]['k']; c_,s_=np.cos(1.5*k),np.sin(1.5*k); R_=np.array([[c_,-s_,0],[s_,c_,0],[0,0,1]]); up_v=v+aw[:,None]*((v-J[sd+'Arm'])@R_.T+J[sd+'Arm']-v); el=lambda q:np.stack([np.linalg.norm(q[f[:,i]]-q[f[:,(i+1)%3]],axis=1) for i in range(3)],1); f=f[~(((el(up_v)/(el(v)+.002)).max(1)>2.6)&(y[f].mean(1)<1.20*S))]
    # ---- repose to the shared rest pose: arms 45 degrees down in one plane, legs almost straight
    Rm={q:np.eye(3) for q in NAMES}; Tm={q:np.zeros(3) for q in NAMES}; NJ={}; dirs={}
    for sd,k in(('Left',1),('Right',-1)):
        c=np.array([k*.70710678,-.70710678,0]); dirs[sd+'Arm']=(J[sd+'ForeArm']-J[sd+'Arm'],c); dirs[sd+'ForeArm']=(J[sd+'Hand']-J[sd+'ForeArm'],c); dirs[sd+'Hand']=(seg[sd]['a1'],c); dirs[sd+'UpLeg']=(J[sd+'Leg']-J[sd+'UpLeg'],np.array([k*.055,-1,.012])); dirs[sd+'Leg']=(J[sd+'Foot']-J[sd+'Leg'],np.array([k*.03,-1,-.05]))
    for q in NAMES:
        par=PAR[q]; PR=Rm[par] if par else np.eye(3); NJ[q]=(NJ[par]+PR@(J[q]-J[par])) if par else J[q].copy(); Rm[q]=rot(un(dirs[q][0]),un(dirs[q][1])) if q in dirs else (np.eye(3) if q.endswith('Foot') or q.endswith('Toe') else PR.copy())
    nv=np.zeros_like(v)
    for q in NAMES: nv+=W[:,ID[q]][:,None]*((v-J[q])@Rm[q].T+NJ[q])
    fl=np.percentile(nv[:,1],.2); [NJ.__setitem__(q,NJ[q]-[0,fl,0]) for q in NAMES]; nn=N
    # ---- inside of the mouth, revealed when the jaw drops
    mz=m[7]; half=(m[4]-m[0])/2*1.3; lv=v[isH&(np.abs(yq)<.0012)&(np.abs(x)<half/1.3)&(z>mz-.05)]; lz=np.polyfit(lv[:,0],lv[:,2],2); Mv,Mf,Mc,Mw=[],[],[],[]; HJ={ID['Head']:1.}; JJ={ID['Jaw']:1.}
    def grid(nu,nv_,fn,wf,col):
        b=len(Mv)
        for i in range(nu+1):
            for j in range(nv_+1): Mv.append(fn(i/nu,j/nv_)); Mw.append(wf(j/nv_)); Mc.append(col)
        for i in range(nu):
            for j in range(nv_): a=b+i*(nv_+1)+j; Mf.extend([[a,a+1,a+nv_+1],[a+1,a+nv_+2,a+nv_+1]])
    arc=lambda t:(lambda q:(q*half,np.polyval(lz,q*half)-.003-.016*abs(q)**3))(t*2-1); yl=lambda t:my+((m[1]+m[5])/2-m[3])*(t*2-1)**2
    grid(12,8,lambda i,j:np.array([arc(i)[0]*(1-.25*np.sin(np.pi*j)),yl(i)+(j-.5)*-.016,arc(i)[1]-.006-np.sin(np.pi*j)*.034]),lambda j:{ID['Head']:1-j,ID['Jaw']:j},(58,10,12))
    grid(12,2,lambda i,j:np.array([arc(i)[0]*.62,yl(i)+.0065-j*.0098*(1-.6*(i*2-1)**2),arc(i)[1]-.007]),lambda j:HJ,(238,232,220)) if n!='romo' else None; grid(12,2,lambda i,j:np.array([arc(i)[0]*.62,yl(i)-.0045-j*.0065,arc(i)[1]-.010]),lambda j:JJ,(226,218,204)); grid(8,4,lambda i,j:np.array([arc(i)[0]*.48,yl(i)-.011+.004*np.sin(np.pi*i),arc(i)[1]-.012-j*.024]),lambda j:JJ,(178,62,66))
    grid(1,1,lambda i,j:np.array([(i*2-1)*half*.8,my+.012-j*.045,np.polyval(lz,0)-.034]),lambda j:{ID['Head']:1-j,ID['Jaw']:j},(40,7,9))
    Mv=np.array(Mv); Mf=np.array(Mf); shift=NJ['Head']-J['Head']; Mn=np.tile([0,0,1.],(len(Mv),1)); MW=np.zeros((len(Mv),len(NAMES))); [MW.__setitem__((i,k_),q) for i,w in enumerate(Mw) for k_,q in w.items()]
    write(f'{OUT}/{n}.glb',n,v,N,uv,f,W,tex,Mv,Mn,Mf,MW,np.array(Mc),NJ,Rm,J,[d[q] for q in('gv','gn','gf','gc')] if 'gv' in d.files else None); print(n,'ok',{q:NJ[q].round(3).tolist() for q in('LeftArm','LeftForeArm','LeftHand','LeftLeg','LeftFoot','Head')},round(os.path.getsize(f'{OUT}/{n}.glb')/1024),'KB')
    dbg=cv2.imread(f'm/{n}-front.png',-1)[:,:,:3].copy()
    for q in NAMES: cv2.circle(dbg,(int(cx+J[q][0]/s),int(fy1-J[q][1]/s)),9,(0,0,255),-1)
    cv2.imwrite(f'g/{n}-dbg.jpg',cv2.resize(dbg[80:2240,150:1580],None,fx=.38,fy=.38,interpolation=cv2.INTER_AREA))
def write(path,n,v,N,uv,f,W,tex,Mv,Mn,Mf,MW,Mc,J,R,J0,G=None):
    from collections import OrderedDict
    B=[]; views=[]; acc=[]; off=0
    def push(b,**k):
        nonlocal off; pad=(-len(b))%4; B.append(b+b'\0'*pad); views.append(dict(buffer=0,byteOffset=off,byteLength=len(b),**k)); off+=len(b)+pad; return len(views)-1
    def A(a,ty,ct,tgt=34962,stride=None,**k): bv=push(a.tobytes(),**({'target':tgt} if tgt else {}),**({'byteStride':stride} if stride else {})); acc.append(dict(bufferView=bv,componentType=ct,count=len(a),type=ty,**k)); return len(acc)-1
    def prim(v,N,f,W,uv=None,col=None,mat=0):
        # reorder for the vertex cache, then quantize
        o=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1)[:,None]; wq=np.round(w*255).astype(int); wq[:,0]+=255-wq.sum(1); lo,hi=v.min(0),v.max(0)
        at={'POSITION':A(v.astype(np.float32),'VEC3',5126,min=[float(q) for q in v.astype(np.float32).min(0)],max=[float(q) for q in v.astype(np.float32).max(0)]),'NORMAL':A(np.hstack([np.round(N*127),np.zeros((len(N),1))]).astype(np.int8),'VEC3',5120,stride=4,normalized=True),'JOINTS_0':A(np.where(wq>0,o,0).astype(np.uint8),'VEC4',5121),'WEIGHTS_0':A(wq.astype(np.uint8),'VEC4',5121,normalized=True)}
        if uv is not None: at['TEXCOORD_0']=A(np.round(np.clip(uv,0,1)*65535).astype(np.uint16),'VEC2',5123,normalized=True)
        if col is not None: at['COLOR_0']=A(np.hstack([np.round(((col/255)**2.2)*255),np.full((len(col),1),255)]).astype(np.uint8),'VEC4',5121,normalized=True)
        ix=f.astype(np.uint16 if len(v)<65536 else np.uint32).ravel(); return dict(attributes=at,indices=A(ix,'SCALAR',5123 if len(v)<65536 else 5125,34963),material=mat)
    prims=[prim(v,N,f,W,uv=uv,mat=0),prim(Mv,Mn,Mf,MW,col=Mc,mat=1)]
    if G: gw=np.zeros((len(G[0]),len(NAMES))); gw[:,ID['Head']]=1; prims.append(prim(G[0],G[1],G[2],gw,col=G[3],mat=2))
    bio=io.BytesIO(); Image.fromarray(tex).save(bio,'WEBP',quality=88,method=6); ib=push(bio.getvalue())
    ibm=np.zeros((len(NAMES),16),np.float32); 
    for i,q in enumerate(NAMES): M=np.eye(4); M[:3,:3]=R[q]; M[:3,3]=-R[q]@J0[q]; ibm[i]=M.T.ravel() # the mesh stays exactly as modelled; bones carry it to the shared pose
    ibi=A(ibm,'MAT4',5126,None); nodes=[]
    for q in NAMES: p=J[q]-(J[PAR[q]] if PAR[q] else 0); ch=[i for i,c in enumerate(NAMES) if PAR[c]==q]; nodes.append(dict(name=q,translation=[float(t) for t in p],**({'children':ch} if ch else {})))
    nn=len(nodes); nodes+=[dict(name='Body',mesh=0,skin=0),dict(name='Root',children=[0,nn])]
    js=dict(asset=dict(version='2.0',generator='FFF character builder'),extensionsUsed=['KHR_mesh_quantization','EXT_texture_webp'],extensionsRequired=['KHR_mesh_quantization','EXT_texture_webp'],scene=0,scenes=[dict(nodes=[nn+1])],nodes=nodes,meshes=[dict(primitives=prims)],materials=[dict(name='photo',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),roughnessFactor=.72,metallicFactor=0)),dict(name='mouth',doubleSided=True,pbrMetallicRoughness=dict(roughnessFactor=1,metallicFactor=0)),dict(name='specs',doubleSided=True,pbrMetallicRoughness=dict(roughnessFactor=.32,metallicFactor=0))],textures=[dict(extensions=dict(EXT_texture_webp=dict(source=0)),sampler=0)],samplers=[dict(magFilter=9729,minFilter=9987)],images=[dict(bufferView=ib,mimeType='image/webp')],skins=[dict(joints=list(range(nn)),inverseBindMatrices=ibi,skeleton=0)],accessors=acc,bufferViews=views,buffers=[dict(byteLength=off)])
    j=json.dumps(js,separators=(',',':')).encode(); j+=b' '*((-len(j))%4); b=b''.join(B); open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(j)+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b)
for n in WHO: rig(n)
