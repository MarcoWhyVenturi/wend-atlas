#!/usr/bin/env python3
"""Repair cross-limb skin influence in the licensed Grab3D land fauna.

Keep the original surface, textures, inverse bind matrices, rig and clips.
Only rewrite JOINTS_0/WEIGHTS_0 in the existing vertex buffers, using a smooth
anatomically situated torso mask and a side-aware shoulder/haunch correction.
The bind pose must remain unchanged to floating-point tolerance.
Requires NumPy. Run after bake-natural-fauna-gait.mjs.
"""
import argparse, json, struct
from pathlib import Path
import numpy as np

SPECIES=('horse','stag','wolf','boar','camel','bear','snowcat')

def smooth(lo,hi,x):
    t=np.clip((x-lo)/max(1e-9,hi-lo),0,1)
    return t*t*(3-2*t)

class Glb:
    def __init__(self,file):
        self.file=file
        raw=file.read_bytes()
        magic,version,size=struct.unpack_from('<4sII',raw,0)
        assert (magic,version,size)==(b'glTF',2,len(raw))
        n,kind=struct.unpack_from('<I4s',raw,12);assert kind==b'JSON'
        self.doc=json.loads(raw[20:20+n])
        n2,kind=struct.unpack_from('<I4s',raw,20+n);assert kind==b'BIN\0'
        self.bin=bytearray(raw[28+n:28+n+n2])
    def read(self,i):
        a=self.doc['accessors'][i];b=self.doc['bufferViews'][a['bufferView']]
        width={'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        dt={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32}[a['componentType']]
        off=b.get('byteOffset',0)+a.get('byteOffset',0);d=np.dtype(dt).itemsize
        return np.ndarray((a['count'],width),dtype=dt,buffer=self.bin,offset=off,strides=(b.get('byteStride',d*width),d))
    def save(self,out):
        js=json.dumps(self.doc,separators=(',',':'),ensure_ascii=False).encode()
        js+=b' '*((-len(js))%4);b=self.bin+b'\0'*((-len(self.bin))%4)
        total=28+len(js)+len(b)
        out.write_bytes(struct.pack('<4sII',b'glTF',2,total)+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b)

def dominant_family(names):
    return np.array([n.startswith(('front','rear','clavicle')) for n in names])

def reweight(file,out):
    g=Glb(file);d=g.doc
    s=d['skins'][0];joints=s['joints'];names=[d['nodes'][n]['name'].lower() for n in joints]
    ibm=g.read(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float)
    bind=np.linalg.inv(ibm);bp=bind[:,:3,3];body=np.array([n.startswith(('hips','spine','chest','root')) for n in names]);limb=dominant_family(names)
    front=[i for i,n in enumerate(names) if n.startswith('frontupr')]
    if len(front)<2:front=[i for i,n in enumerate(names) if n.startswith('clavicle')]
    rear=[i for i,n in enumerate(names) if n.startswith('rearupr')]
    if len(rear)<2:
        rear=[i for i,n in enumerate(names) if n.startswith('rearleg') and n.endswith('02')]
        if len(rear)<2:rear=[i for i,n in enumerate(names) if n.startswith('rearlwr')]
    assert len(front)>=2 and len(rear)>=2,(file,front,rear)
    # The source inverse-bind transforms define anchors in the mesh's own
    # coordinate frame even when an armature's imported X is asymmetric.
    F=np.median(bp[front],axis=0);R=np.median(bp[rear],axis=0)
    length=F[2]-R[2];assert length>.1,(file,F,R)
    wfront=max(np.max(np.abs(bp[front,0]-F[0])),.04)
    wrear=max(np.max(np.abs(bp[rear,0]-R[0])),.04)
    axial=np.array([i for i in range(len(names)) if body[i] and not names[i].startswith('root')])
    front_family=np.array([n.startswith(('front','clavicle')) for n in names])
    rear_family=np.array([n.startswith('rear') for n in names])
    joint_relative_x=bp[:,0]-np.where(front_family,F[0],R[0])
    side_joint=np.sign(joint_relative_x)
    changed=0;report=[]
    for mesh in d['meshes']:
      for prim in mesh['primitives']:
        at=prim['attributes'];p=g.read(at['POSITION']).astype(float)
        jv=g.read(at['JOINTS_0']);wv=g.read(at['WEIGHTS_0']);j=jv.copy();w=wv.astype(float)
        n=len(p);h=np.ptp(p[:,1]);ground=p[:,1].min()
        q=np.zeros((n,len(joints)),dtype=float)
        np.add.at(q,(np.repeat(np.arange(n),4),j.reshape(-1)),w.reshape(-1))
        t=(p[:,2]-R[2])/length;u=np.clip(t,0,1)
        xmid=R[0]+(F[0]-R[0])*u
        anchorY=R[1]+(F[1]-R[1])*u
        width=wrear+(wfront-wrear)*u
        rel=p[:,0]-xmid;side=np.sign(rel)
        # Central abdomen/rib cage, smoothly tapering at upper leg roots.
        # Keep the muscle envelope but do not let a moving knee or opponent
        # leg pull the belly down. The floor threshold follows each animal.
        y0=anchorY-.39*np.maximum(.05,anchorY-ground)
        longitudinal=smooth(.015,.27,t)*(1-smooth(.73,.985,t))
        vertical=smooth(-.065*h,.045*h,p[:,1]-y0)
        lateral=1-smooth(1.20,2.10,np.abs(rel)/width)
        mask=np.clip(longitudinal*vertical*lateral,0,1)
        # On the belly's midsagittal surface the torso correction is allowed
        # across the full width, including lateral abdominal flank.
        skin_alpha=mask*.97
        body_old=q*body[None,:]
        body_sum=body_old.sum(1)
        body_target=body_old/np.maximum(body_sum[:,None],1e-12)
        # If the auto-rig attached a belly vertex entirely to a thigh, use
        # nearest axial longitudinal anchors, with a continuous soft blend.
        dz=(p[:,2,None]-bp[axial,2][None,:])/length
        dy=(p[:,1,None]-bp[axial,1][None,:])/max(h,.001)
        nearest=np.exp(-(dz*dz/.045+dy*dy*.9))
        nearest/=np.maximum(nearest.sum(1,keepdims=True),1e-12)
        alt=np.zeros_like(q);alt[:,axial]=nearest
        # Do not preserve a lone tiny accidental spine weight; blend a
        # geometric axial distribution wherever the original body evidence
        # is weak.
        evidence=smooth(.06,.55,body_sum)
        target=body_target*evidence[:,None]+alt*(1-evidence[:,None])
        qnew=(1-skin_alpha[:,None])*q+skin_alpha[:,None]*target
        # Restrict cross-side thigh/shoulder influences only on unmistakably
        # lateral and below-root vertices. This leaves sternum and groin
        # blending intact; it prevents the other side's foot pulling skin.
        side_alpha=smooth(.55,1.0,np.abs(rel)/width)*(1-smooth(-.09*h,.02*h,p[:,1]-anchorY))*.86
        opposite=(side[:,None]*side_joint[None,:]<0)&limb[None,:]
        opposite_weight=(qnew*opposite).sum(1)
        qnew*=1-side_alpha[:,None]*opposite
        qnew/=np.maximum(qnew.sum(1,keepdims=True),1e-12)
        # Only touch vertices with a meaningful correction. Keep source UVs,
        # normals, topology, texture and nonaffected skin bytes unchanged.
        delta=np.abs(qnew-q).sum(1);affected=delta>.025
        jj=np.argpartition(qnew,-4,axis=1)[:,-4:]
        ww=np.take_along_axis(qnew,jj,axis=1)
        order=np.argsort(-ww,axis=1);jj=np.take_along_axis(jj,order,axis=1);ww=np.take_along_axis(ww,order,axis=1)
        ww/=np.maximum(ww.sum(1,keepdims=True),1e-12)
        # Bind-space geometry is invariant because every source skin matrix
        # bind*inverseBind is identity. The original and repaired weights
        # both sum to one and the vertex coordinates do not change.
        assert np.max(np.abs(bind@ibm-np.eye(4)))<1e-5
        assert np.all(np.isfinite(ww)) and np.max(np.abs(ww.sum(1)-1))<1e-6
        jv[affected]=jj[affected].astype(jv.dtype);wv[affected]=ww[affected].astype(wv.dtype)
        changed+=int(affected.sum())
        core=mask>.7
        distal=limb&~np.array([('upr' in sn or 'clavicle' in sn) for sn in names])
        newlimb=(wv*limb[jv]).sum(1);oldlimb=(w*limb[j]).sum(1)
        newdistal=(wv*distal[jv]).sum(1);olddistal=(w*distal[j]).sum(1)
        report.append({'vertices':n,'changed':int(affected.sum()),'core':int(core.sum()),'coreLegBefore':float(oldlimb[core].mean()),'coreLegAfter':float(newlimb[core].mean()),'coreDistalBefore':float(olddistal[core].mean()),'coreDistalAfter':float(newdistal[core].mean()),'oppositeAffected':int(((side_alpha*opposite_weight)>.025).sum())})
    d.setdefault('extras',{})['wendAnatomicalSkin']=1
    g.save(out)
    print(json.dumps({'model':file.name,'changed':changed,'primitives':report}))
    return changed

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--species',choices=SPECIES)
    a=p.parse_args();a.out.mkdir(exist_ok=True,parents=True)
    for s in SPECIES:
        if a.species and s!=a.species:continue
        for lod in ('map','study'):
            name=f'{s}-{lod}.glb'
            reweight(a.source/name,a.out/name)
