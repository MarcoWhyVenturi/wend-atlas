#!/usr/bin/env python3
"""Refine the attributed Red-tailed Hawk head to its real Buteo profile.
Reference forms: https://www.allaboutbirds.org/guide/Red-tailed_Hawk/id
and https://commons.wikimedia.org/wiki/File:Red-tailed_hawk_(44371).jpg .
Preserve UVs, skin weights, jaw rig and source texture data.
"""
import argparse, importlib.util, math, io
from PIL import Image
from pathlib import Path
spec=importlib.util.spec_from_file_location("avian_reference",Path(__file__).with_name("refine-avian-reference.py"))
r=importlib.util.module_from_spec(spec);spec.loader.exec_module(r)
MARKER="buteo-cere-hook-v1"
def revise(path):
    g=r.m.Glb(path);ex=g.doc["asset"].setdefault("extras",{})
    if ex.get("wendRaptorHead")==MARKER:return
    assert ex.get("wendFlightAnatomy")==r.MARKER
    names=[g.doc["nodes"][i]["name"] for i in g.doc["skins"][0]["joints"]]
    jaw=names.index("Jaw");count=0
    def beak(v,jawweight):
        x,y,z=v
        # Broaden the base, expose only a little cere, straighten the short
        # lower bill and shorten the hook without flattening the upper arc.
        along=r.m.smooth(.180,.232,z)
        width=1.16+.10*(1-along)
        y2=.476+(y-.476)*.88
        return (x*width,y2+.0055*jawweight,z+.0165-.004*along+.002*jawweight)
    def face(v):
        x,y,z=v;ax=abs(x)
        # A low, solid brow above the orbit and gently tapered forehead,
        # rather than a round pigeon-like head and a separate cylindrical bill.
        head=r.m.smooth(.135,.17,z)*r.m.smooth(.445,.477,y)
        crown=head*r.m.smooth(.498,.528,y)
        brow=math.exp(-((ax-.041)/.011)**2-((y-.493)/.010)**2-((z-.183)/.025)**2)
        central=(1-r.m.smooth(.011,.029,ax))*r.m.smooth(.185,.207,z)*r.m.smooth(.458,.473,y)*(1-r.m.smooth(.496,.513,y))
        return (x,y-.006*crown,z-.006*central+.001*crown)
    def eye(v):
        x,y,z=v
        center=.043 if x>=0 else -.043
        return (center+(x-center)*.78+(.0013 if x>=0 else -.0013),.485+(y-.485)*1.04,.186+(z-.186)*1.07)
    def normal(v,n,fn):
        eps=1e-5;cols=[]
        for i in range(3):
            a=list(v);b=list(v);a[i]+=eps;b[i]-=eps
            cols.append(tuple((x-y)/(2*eps) for x,y in zip(fn(a),fn(b))))
        a,b,c=cols
        cross=lambda x,y:(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0])
        ab=cross(a,b);bc=cross(b,c);ca=cross(c,a)
        v2=tuple(n[0]*bc[i]+n[1]*ca[i]+n[2]*ab[i] for i in range(3))
        return r.m.unit(v2)
    for mesh in g.doc["meshes"]:
        for p in mesh["primitives"]:
            mat=g.doc["materials"][p["material"]].get("name","").split(".")[0]
            if mat not in ("Beak","Plumage","Eye_Dark","Eyelid"):continue
            at=p["attributes"];v=r.rows(g,at["POSITION"]);n=r.rows(g,at["NORMAL"]);nv=[];nn=[]
            js=r.rows(g,at["JOINTS_0"]);ws=r.rows(g,at["WEIGHTS_0"])
            for pos,norm,j,w in zip(v,n,js,ws):
                jw=sum(f for k,f in zip(j,w) if k==jaw)
                fn=(lambda q:beak(q,jw)) if mat=="Beak" else face if mat=="Plumage" else eye
                dst=fn(pos);nv.append(dst);nn.append(normal(pos,norm,fn) if dst!=pos else norm)
                if dst!=pos:count+=1
            r.replace_vector(g,at["POSITION"],nv);r.replace_vector(g,at["NORMAL"],nn)
            if mat=="Beak":
                colors=r.rows(g,at["COLOR_0"]);out=[]
                for pos,c in zip(v,colors):
                    # Existing yellow cere / dark nostrils retained, with a
                    # subtle slate keratin grade instead of shiny solid black.
                    if c[0]>.2:
                        t=r.m.smooth(.183,.194,pos[2]);target=(.49,.29,.034)
                        out.append(tuple(q*(1-.24*t)+u*.24*t for q,u in zip(c,target)))
                    elif c[0]>.0045 and pos[2]>.193:
                        t=r.m.smooth(.193,.232,pos[2]);target=(.027,.037,.048)
                        base=tuple(q+u*(1-.78*t) for q,u in zip(c,target))
                        cere=(1-r.m.smooth(.204,.211,pos[2]))*r.m.smooth(.475,.483,pos[1])
                        out.append(tuple(q*(1-cere)+u*cere for q,u in zip(base,(.53,.33,.046))))
                    else:out.append(c)
                r.replace_vector(g,at["COLOR_0"],out)
    for mat in g.doc["materials"]:
        name=mat.get("name","").split(".")[0]
        if name=="Eye_Dark":
            mat["pbrMetallicRoughness"]["roughnessFactor"]=.33
            mat["extensions"]["KHR_materials_clearcoat"].update(clearcoatFactor=.18,clearcoatRoughnessFactor=.19)
            # Retain the existing authored UV and pupil texture, bringing the
            # dark brown iris into a realistic readable amber-brown range.
            texture=mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]
            img=g.doc["images"][g.doc["textures"][texture]["source"]]
            bv=g.doc["bufferViews"][img["bufferView"]];start=bv.get("byteOffset",0)
            old=Image.open(io.BytesIO(bytes(g.data[start:start+bv["byteLength"]]))).convert("RGB")
            pixels=[]
            for yy in range(old.height):
                for xx in range(old.width):
                    rgb=old.getpixel((xx,yy)); x=(xx-(old.width-1)/2)/(old.width/2);y=(yy-(old.height-1)/2)/(old.height/2);rad=math.hypot(x,y)
                    ann=r.m.smooth(.46,.59,rad)*(1-r.m.smooth(.88,.99,rad))
                    pigment=.77+.23*math.sin(23*math.atan2(y,x)+17*rad)*math.sin(11*math.atan2(y,x)-8*rad)
                    q=(100*pigment,64*pigment,27*pigment)
                    amount=ann*.68
                    pixels.append(tuple(round(v*(1-amount)+u*amount) for v,u in zip(rgb,q)))
            old.putdata(pixels);buf=io.BytesIO();old.save(buf,format="JPEG",quality=96);data=buf.getvalue()
            g.data.extend(b"\0"*((-len(g.data))%4));off=len(g.data);g.data.extend(data);g.data.extend(b"\0"*((-len(g.data))%4))
            img["bufferView"]=len(g.doc["bufferViews"]);g.doc["bufferViews"].append({"buffer":0,"byteOffset":off,"byteLength":len(data)})
        if name=="Beak":
            mat["pbrMetallicRoughness"]["roughnessFactor"]=.50
            mat["extensions"]["KHR_materials_clearcoat"].update(clearcoatFactor=.10,clearcoatRoughnessFactor=.25)
    assert count>0
    ex["wendRaptorHead"]=MARKER
    ex["modifications"]=ex["modifications"].rstrip(".")+". Sculpted the red-tailed hawk brow, cere and hooked bill profile and corrected eye reflectance."
    g.save();print(path.name,count,"head vertices refined")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--root",type=Path,default=Path(__file__).resolve().parents[1]/"public/map/3d/rigged");args=p.parse_args()
    for lod in ("map","study"):revise(args.root/f"hawk-{lod}.glb")
