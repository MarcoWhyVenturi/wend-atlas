#!/usr/bin/env python3
"""Refine airborne anatomy in the optimized Vinish.dev bird studies.

Patch only flight animation keyframes (no geometry/skin/texture replacements).
The original assets are CC BY 4.0; their author and attribution remain embedded.
Run after prepare-rigged-birds.py. On already refined files this is idempotent.
"""
from pathlib import Path
import argparse
import bisect
import json
import math
import struct

MARKER = "avian-flight-anatomy-v2"
TUCK = {
    # Raptor: folded, feathered thigh against body; free talons below tail.
    "hawk": (90, -105, -115, 90),
    # Gull: compact rearward webbed feet; raven: hocks folded rearward.
    "gull": (10, 20, 83, -135),
    "raven": (10, 18, 80, -150),
}
PROFILES = {
    # Wingtip elasticity, tail trim, rhythmic toe flex, vertical glide damping.
    "hawk": (2.0, 1.4, 1.2, .54),
    "gull": (4.5, 2.0, 1.8, .62),
    "raven": (5.5, 3.5, 2.2, .66),
}
STEADY = {"Fly", "Glide", "Bank Turn"}
TRANSITION = {"Take Off", "Land"}

def dot(a, b):
    return sum(x*y for x,y in zip(a,b))

def unit(q):
    length=math.sqrt(dot(q,q))
    return tuple(v/length for v in q)

def slerp(a,b,t):
    d=dot(a,b)
    if d<0: b=tuple(-v for v in b);d=-d
    d=min(1,max(-1,d))
    if d>.9995:
        return unit(tuple(x+(y-x)*t for x,y in zip(a,b)))
    theta=math.acos(d);sn=math.sin(theta)
    return tuple((x*math.sin((1-t)*theta)+y*math.sin(t*theta))/sn for x,y in zip(a,b))

def quat_axis(axis,angle):
    h=math.radians(angle)*.5;v=[0.,0.,0.,math.cos(h)];v[axis]=math.sin(h)
    return tuple(v)

def quat_mul(a,b):
    ax,ay,az,aw=a;bx,by,bz,bw=b
    return unit((aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,
                 aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz))

def smooth(a,b,x):
    t=min(1,max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)

class Glb:
    def __init__(self,path):
        self.path=path
        raw=path.read_bytes()
        magic,version,size=struct.unpack_from("<4sII",raw)
        assert (magic,version,size)==(b"glTF",2,len(raw))
        n,kind=struct.unpack_from("<I4s",raw,12)
        assert kind==b"JSON"
        self.doc=json.loads(raw[20:20+n])
        size,kind=struct.unpack_from("<I4s",raw,20+n)
        assert kind==b"BIN\0" and len(raw)==28+n+size
        self.data=bytearray(raw[28+n:])
    def read(self,i):
        a=self.doc["accessors"][i];v=self.doc["bufferViews"][a["bufferView"]]
        count={"SCALAR":1,"VEC3":3,"VEC4":4}[a["type"]]
        assert a["componentType"]==5126
        start=v.get("byteOffset",0)+a.get("byteOffset",0);stride=v.get("byteStride",count*4)
        return [struct.unpack_from("<"+"f"*count,self.data,start+j*stride) for j in range(a["count"])]
    def accessor(self,kind,rows):
        n=len(self.doc["bufferViews"]);idx=len(self.doc["accessors"]);width=len(rows[0])
        self.data.extend(b"\0"*((-len(self.data))%4))
        offset=len(self.data)
        self.data.extend(struct.pack("<"+"f"*(len(rows)*width),*(x for r in rows for x in r)))
        self.doc["bufferViews"].append({"buffer":0,"byteOffset":offset,"byteLength":len(rows)*width*4})
        acc={"bufferView":n,"componentType":5126,"count":len(rows),"type":kind}
        if kind=="SCALAR":acc.update(min=[min(r[0] for r in rows)],max=[max(r[0] for r in rows)])
        self.doc["accessors"].append(acc)
        return idx
    def save(self):
        self.doc["buffers"][0]["byteLength"]=len(self.data)
        payload=json.dumps(self.doc,ensure_ascii=False,separators=(",",":")).encode("utf8")
        payload+=b" "*((-len(payload))%4)
        raw=struct.pack("<4sII",b"glTF",2,28+len(payload)+len(self.data))+struct.pack("<I4s",len(payload),b"JSON")+payload+struct.pack("<I4s",len(self.data),b"BIN\0")+self.data
        self.path.write_bytes(raw)

def sample(ts,vs,t,rotation):
    j=min(len(ts)-1,bisect.bisect_right(ts,t));i=max(0,j-1)
    if i==j: return vs[j]
    u=min(1,max(0,(t-ts[i])/max(1e-8,ts[j]-ts[i])))
    return slerp(vs[i],vs[j],u) if rotation else tuple(x+(y-x)*u for x,y in zip(vs[i],vs[j]))

def refine(path,species):
    glb=Glb(path);doc=glb.doc;extras=doc["asset"].setdefault("extras",{})
    if extras.get("wendFlightAnatomy")==MARKER:
        print(path.name,"already refined");return
    names=[n.get("name","") for n in doc["nodes"]]
    assert "Vinish" in doc["asset"]["copyright"] or "vinish" in doc["asset"]["copyright"].lower()
    legnames=("Thigh","Shin","Hock","Foot") if species=="raven" else ("Thigh","Shin","Tarsus","Toes")
    legmap={("Left"+n if species=="raven" else n+"_L"):(i,1) for i,n in enumerate(legnames)}
    legmap.update({("Right"+n if species=="raven" else n+"_R"):(i,-1) for i,n in enumerate(legnames)})
    flex,tailamp,toeflex,damping=PROFILES[species]
    num=0
    for anim in doc["animations"]:
        clip=anim["name"]
        if clip not in STEADY | TRANSITION:continue
        # Read original hips altitude for raven's takeoff and landing blend.
        alt=None
        if clip in TRANSITION:
            for c in anim["channels"]:
                ta=c["target"]
                if names[ta["node"]]=="Hips" and ta["path"]=="translation":
                    sampler=anim["samplers"][c["sampler"]]
                    alt=([r[0] for r in glb.read(sampler["input"])],glb.read(sampler["output"]))
            assert alt is not None
        def airborne(t):
            if alt is None:return 1
            return smooth(.265,.365,sample(*alt,t,False)[1])
        for c in anim["channels"]:
            ta=c["target"];name=names[ta["node"]];pathkind=ta["path"];rot=pathkind=="rotation"
            leg=rot and name in legmap
            tail=rot and name in ("Tail","Tail1")
            wrist=rot and ("Wing_Hand_" in name or name in ("LeftWingHand","RightWingHand"))
            feather=rot and ("Prim" in name or "Primaries" in name)
            bob=pathkind=="translation" and name==("Hips" if species=="raven" else "Root")
            if not (leg or tail or wrist or feather or bob):continue
            if clip in TRANSITION and not leg:continue
            old=anim["samplers"][c["sampler"]]
            assert old.get("interpolation","LINEAR") in ("LINEAR","STEP")
            ts=[r[0] for r in glb.read(old["input"])];vs=glb.read(old["output"])
            if old.get("interpolation")=="STEP":assert all(max(abs(x-y) for x,y in zip(vs[0],r))<1e-5 for r in vs)
            # Keep every source key, sample formerly constant curves when adding
            # a small, cyclic flight adjustment. Exact endpoints retained.
            start,end=ts[0],ts[-1]
            if len(ts)<5 and clip not in TRANSITION:
                steps=max(8,round((end-start)*24));times=[start+(end-start)*i/steps for i in range(steps+1)]
            else:times=ts
            rows=[];mean=sum(r[1] for r in vs)/len(vs) if bob else 0
            for t in times:
                phase=(t-start)/max(1e-6,end-start);w=2*math.pi*phase
                wave=math.sin(w);ease=1 if clip!="Glide" else .42
                orig=sample(ts,vs,t,rot)
                if leg:
                    i,side=legmap[name]
                    # Both legs remain tucked throughout level flight. A few
                    # degrees of compliant response keep the result alive.
                    angle=TUCK[species][i]+toeflex*ease*math.sin(w+i*.68+(.14 if side<0 else 0))*(.45 if i<2 else 1)
                    target=quat_axis(0,angle)
                    q=slerp(orig,target,airborne(t))
                elif bob:
                    q=(orig[0],mean+(orig[1]-mean)*(damping if clip!="Glide" else .72),orig[2])
                elif tail:
                    q=quat_mul(orig,quat_axis(0,tailamp*ease*math.sin(w+.5)))
                else:
                    side=1 if name.startswith("Left") or "_L" in name else -1
                    amp=flex*(1 if wrist else .42)*(1 if clip!="Glide" else .35)
                    # Delayed local wrist/primary compliance on the recovering
                    # stroke instead of rigidly hinging the entire wing plane.
                    q=quat_mul(orig,quat_axis(2,side*amp*math.sin(w-.55-(.5 if feather else 0))))
                rows.append(q)
            if rot:
                for j in range(1,len(rows)):
                    if dot(rows[j-1],rows[j])<0:rows[j]=tuple(-v for v in rows[j])
            ni=old["input"] if times==ts else glb.accessor("SCALAR",[(t,) for t in times])
            no=glb.accessor("VEC4" if rot else "VEC3",rows)
            c["sampler"]=len(anim["samplers"]);anim["samplers"].append({"input":ni,"output":no,"interpolation":"LINEAR"})
            num+=1
    assert num>=32
    extras["wendFlightAnatomy"]=MARKER
    extras["modifications"]=(extras.get("modifications","").rstrip(".")+". Airborne leg tucks, reduced body bob, species-specific tail and wingtip compliance; raven takeoff/landing extension retained.")
    print(path.name,num,"channels refined")
    glb.save()

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]/"public/map/3d/rigged")
    args=parser.parse_args()
    for species in TUCK:
        for lod in ("map","study"):
            refine(args.root/f"{species}-{lod}.glb",species)
