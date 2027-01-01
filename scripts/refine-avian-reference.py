#!/usr/bin/env python3
"""Reference-based flight revision of the attributed Vinish.dev bird LODs.

Run after prepare-rigged-birds.py and refine-avian-flight.py. The 2019
Anatomical Society study distinguishes flexed perching-bird hindlimbs from
rearward raptor hindlimbs (doi:10.1111/joa.12960). Cornell Lab identification
guides describe the raven's tapered tail and characteristic wing shapes.
Flight cadence is an artistic cruise approximation, not a claimed measured
species constant (see doi:10.1038/s41598-018-35880-9 for observed hawk flight).
"""
from pathlib import Path
import argparse, importlib.util, math, struct
spec=importlib.util.spec_from_file_location("avian_base",Path(__file__).with_name("refine-avian-flight.py"))
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
MARKER="avian-flight-anatomy-v3"
# Anatomically folded knees/hocks; compact toes below rump or belly.
ANGLES={"hawk":(110.4,-108,-96.4,60),"gull":(-43.9,83.8,57.8,90),"raven":(-57,79.9,-131.7,-70)}
FLY_DURATION={"hawk":.40,"gull":.34,"raven":.38}
LEG_FLEX={"hawk":.65,"gull":.75,"raven":.7}

def access_format(g,i):
    a=g.doc["accessors"][i];v=g.doc["bufferViews"][a["bufferView"]]
    width={"VEC3":3,"VEC4":4}[a["type"]]
    fmt={5121:"B",5123:"H",5125:"I",5126:"f"}[a["componentType"]]
    size=struct.calcsize("<"+fmt*width)
    return a,v.get("byteOffset",0)+a.get("byteOffset",0),v.get("byteStride",size),"<"+fmt*width

def rows(g,i):
    a,start,stride,fmt=access_format(g,i)
    return [struct.unpack_from(fmt,g.data,start+j*stride) for j in range(a["count"])]

def replace_vector(g,i,data):
    a,start,stride,fmt=access_format(g,i)
    for j,row in enumerate(data):struct.pack_into(fmt,g.data,start+j*stride,*row)
    if "min" in a:a["min"]=[min(v[k] for v in data) for k in range(len(data[0]))]
    if "max" in a:a["max"]=[max(v[k] for v in data) for k in range(len(data[0]))]

def raven_tail(g):
    """Subtle wedge: lengthen inner rectrices, shorten outer feathers,
    smoothly anchored at their shared base; keep UVs/skin unchanged."""
    js=g.doc["skins"][0]["joints"];names=[g.doc["nodes"][j].get("name","") for j in js]
    tailids={j for j,n in enumerate(names) if n in ("Tail1","LeftTailFan_End","RightTailFan_End")}
    seen=set();modified=0
    def warp(x,z):
        f=m.smooth(.16,.29,-z)
        # x varies over the feather width, and the deformation fades at base.
        width=m.smooth(.008,.056,abs(x))
        dz=f*(-.025+.048*width)
        return z+dz
    for mesh in g.doc["meshes"]:
        for p in mesh["primitives"]:
            at=p["attributes"];pos=at["POSITION"]
            if pos in seen:continue
            seen.add(pos);vs=rows(g,pos);joint=rows(g,at["JOINTS_0"]);weight=rows(g,at["WEIGHTS_0"]);norm=rows(g,at["NORMAL"]);nv=[];nn=[]
            for v,j,w,n in zip(vs,joint,weight,norm):
                x,y,z=v
                tw=sum(wk for jk,wk in zip(j,w) if jk in tailids)
                if tw<.5 or z>-.16:nv.append(v);nn.append(n);continue
                z2=z+tw*(warp(x,z)-z);nv.append((x,y,z2));modified+=1
                e=1e-5;dx=tw*(warp(x+e,z)-warp(x-e,z))/(2*e);dzz=1+tw*((warp(x,z+e)-warp(x,z-e))/(2*e)-1)
                nz=n[2]/max(.35,dzz);nn.append(m.unit((n[0]-dx*nz,n[1],nz)))
            replace_vector(g,pos,nv);replace_vector(g,at["NORMAL"],nn)
    assert modified>0
    return modified

def revise(path,species):
    g=m.Glb(path);d=g.doc;ex=d["asset"].setdefault("extras",{})
    if ex.get("wendFlightAnatomy")==MARKER:return
    assert ex.get("wendFlightAnatomy")=="avian-flight-anatomy-v2"
    names=[n.get("name","") for n in d["nodes"]]
    legnames=("Thigh","Shin","Hock","Foot") if species=="raven" else ("Thigh","Shin","Tarsus","Toes")
    legmap={("Left"+n if species=="raven" else n+"_L"):(i,1) for i,n in enumerate(legnames)}
    legmap.update({("Right"+n if species=="raven" else n+"_R"):(i,-1) for i,n in enumerate(legnames)})
    count=0
    for a in d["animations"]:
        clip=a["name"]
        if clip not in m.STEADY|m.TRANSITION:continue
        cyclic=clip in ("Fly","Glide")
        duration=max(g.read(a["samplers"][c["sampler"]]["input"])[-1][0] for c in a["channels"])
        alt=None
        if clip in m.TRANSITION:
            for c in a["channels"]:
                if names[c["target"]["node"]]=="Hips" and c["target"]["path"]=="translation":
                    sa=a["samplers"][c["sampler"]];alt=([r[0] for r in g.read(sa["input"])],g.read(sa["output"]))
        for c in a["channels"]:
            ta=c["target"];name=names[ta["node"]];rot=ta["path"]=="rotation"
            leg=rot and name in legmap
            if not cyclic and not leg:continue
            sa=a["samplers"][c["sampler"]];ts=[x[0] for x in g.read(sa["input"])];vs=g.read(sa["output"])
            if cyclic:
                # Deterministic resampling over one full action with a C1-ish
                # smooth seam; no near-end neutral-pose snap on repeat.
                times=[duration*i/48 for i in range(49)]
            else:times=ts
            blend=lambda x,y,u:m.slerp(x,y,u) if rot else tuple(p+(q-p)*u for p,q in zip(x,y))
            seam=blend(vs[0],vs[-1],.5)
            mean=sum(v[1] for v in vs)/len(vs) if not rot and name in ("Hips","Root") and ta["path"]=="translation" else None
            result=[]
            for t in times:
                p=t/duration;w=2*math.pi*p;orig=m.sample(ts,vs,t,rot)
                if leg:
                    i,side=legmap[name]
                    ang=ANGLES[species][i]+LEG_FLEX[species]*math.sin(w+i*.72+(.11 if side<0 else 0))*(.38 if i<2 else 1)
                    target=m.quat_axis(0,ang)
                    airborne=1 if alt is None else m.smooth(.265,.365,m.sample(*alt,t,False)[1])
                    val=m.slerp(orig,target,airborne)
                else:
                    val=orig
                    if mean is not None and clip=="Fly":val=(val[0],mean+(val[1]-mean)*.48,val[2])
                if cyclic and not leg:
                    # Only the seam correction, not a new artificial flap.
                    weight=1-m.smooth(0,.15,min(p,1-p))
                    if weight>0:val=blend(val,seam,weight)
                    if mean is not None and clip=="Fly":val=(val[0],mean+(val[1]-mean)*.70,val[2])
                result.append(val)
            if cyclic:result[-1]=result[0]
            if rot:
                for j in range(1,len(result)):
                    if m.dot(result[j-1],result[j])<0:result[j]=tuple(-v for v in result[j])
            if clip=="Fly":times=[x/duration*FLY_DURATION[species] for x in times]
            ni=g.accessor("SCALAR",[(t,) for t in times]);no=g.accessor("VEC4" if rot else "VEC3",result)
            c["sampler"]=len(a["samplers"]);a["samplers"].append({"input":ni,"output":no,"interpolation":"LINEAR"});count+=1
        # Drop unused samplers (and their old long Fly durations) while preserving
        # exact source clip semantics elsewhere. All active input keys retained.
        active=sorted({c["sampler"] for c in a["channels"]})
        remap={i:j for j,i in enumerate(active)};a["samplers"]=[a["samplers"][i] for i in active]
        for c in a["channels"]:c["sampler"]=remap[c["sampler"]]
    modified=raven_tail(g) if species=="raven" else 0
    ex["wendFlightAnatomy"]=MARKER
    ex["modifications"]=ex.get("modifications","").rstrip(".")+". Species-specific flight hindlimb posture, seamless cruise wingbeat cadence and raven rectrix silhouette."
    g.save()
    print(path.name,count,"flight tracks",modified,"tail vertices")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]/"public/map/3d/rigged");arg=p.parse_args()
    for s in ANGLES:
        for lod in ("map","study"):revise(arg.root/f"{s}-{lod}.glb",s)
