#!/usr/bin/env python3
"""Loss-bounded 512px browser texture packing for the sourced CC0 Blender LODs.
Does not change mesh attributes, UV coordinates, topology, attribution or model scale.
Usage: python scripts/compact-natural-glb.py SOURCE_DIR DEST_DIR
"""
from pathlib import Path
from PIL import Image
import io, json, struct, sys, hashlib
source,dest=map(Path,sys.argv[1:3]);dest.mkdir(parents=True,exist_ok=True)
for path in sorted(source.glob('nature-*.glb')):
    raw=path.read_bytes();magic,version,total=struct.unpack_from('<4sII',raw);assert (magic,version,total)==(b'glTF',2,len(raw))
    n,typ=struct.unpack_from('<I4s',raw,12);j=json.loads(raw[20:20+n]);assert typ==b'JSON'
    offset=20+n;size,typ=struct.unpack_from('<I4s',raw,offset);assert typ==b'BIN\0';binary=raw[offset+8:offset+8+size]
    imgs={i['bufferView']:i for i in j.get('images',[])}
    revised=bytearray()
    for k,v in enumerate(j['bufferViews']):
        start=v.get('byteOffset',0);payload=binary[start:start+v['byteLength']]
        if k in imgs:
            im=Image.open(io.BytesIO(payload));im.thumbnail((512,512),Image.Resampling.LANCZOS);output=io.BytesIO()
            # Actual needle mask uses transparent source; keep it lossless for alpha test.
            if 'A' in im.getbands():
                im.save(output,format='PNG',optimize=True);imgs[k]['mimeType']='image/png'
            else:
                im.convert('RGB').save(output,format='JPEG',quality=91,subsampling=0,optimize=True);imgs[k]['mimeType']='image/jpeg'
            payload=output.getvalue()
        while len(revised)%4:revised.append(0)
        v['byteOffset']=len(revised);v['byteLength']=len(payload);revised.extend(payload)
    while len(revised)%4:revised.append(0)
    for material in j.get('materials',[]):
        if 'twig' in material.get('name',''):
            material['alphaMode']='MASK';material['alphaCutoff']=.42;material['doubleSided']=True
    credits={'nature-boulder':'Boulder 01, Rico Cilliers, Poly Haven, CC0 1.0',
             'nature-moss':'Rock Moss Set 01, Kless Gyzen, Poly Haven, CC0 1.0',
             'nature-cliff':'Coastal Cliff 01, Rico Cilliers and Rob Tuytel, Poly Haven, CC0 1.0',
             'nature-pines':'Pine Sapling Small, Rico Cilliers and Rob Tuytel, Poly Haven, CC0 1.0',
             'nature-needles':'Pine Sapling Small, Rico Cilliers and Rob Tuytel, Poly Haven, CC0 1.0; WEND geometric needle LOD'}
    j['asset']['copyright']=credits[path.stem]
    j['asset']['extras']={'adaptation':'WEND Living Atlas, normalized Blender LOD; CC0 source rights preserved'}
    j['buffers'][0]['byteLength']=len(revised)
    data=json.dumps(j,separators=(',',':')).encode();data+=b' '*((-len(data))%4)
    glb=struct.pack('<4sII',b'glTF',2,12+8+len(data)+8+len(revised))+struct.pack('<I4s',len(data),b'JSON')+data+struct.pack('<I4s',len(revised),b'BIN\0')+revised
    (dest/path.name).write_bytes(glb)
    print(path.name,len(raw),'->',len(glb),flush=True)
models=json.loads((source/'manifest.json').read_text())
needle_glb=(dest/'nature-needles.glb').read_bytes()
needle_json=json.loads(needle_glb[20:20+struct.unpack_from('<I',needle_glb,12)[0]])
for node in needle_json['nodes']:
    n=sum(needle_json['accessors'][x['indices']]['count']//3 for x in needle_json['meshes'][node['mesh']]['primitives'])
    r=next(r for r in models if r['node']==node['name'].replace('-needles',''))
    r['needlesTriangles']=n;r['totalRuntimeTriangles']=r['triangles']+n
manifest={'models':models,'files':[{'name':f.name,'bytes':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in sorted(dest.glob('*.glb'))]}
(dest/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
