"""Pack original WEND modular Blender LODs for WebGL without changing geometry."""
import hashlib,io,json,struct,sys
from pathlib import Path
from PIL import Image
src=Path(sys.argv[1]);out=Path(sys.argv[2]);out.parent.mkdir(parents=True,exist_ok=True)
d=src.read_bytes();head,n=struct.unpack_from('<4sII',d,0)[:2],struct.unpack_from('<I',d,12)[0]
assert head==(b'glTF',2)
j=json.loads(d[20:20+n]);start=20+n;length,typ=struct.unpack_from('<I4s',d,start);assert typ==b'BIN\0'
binary=d[start+8:start+8+length];imgs={i['bufferView']:i for i in j.get('images',[])};revised=bytearray()
for k,v in enumerate(j['bufferViews']):
    off=v.get('byteOffset',0);payload=binary[off:off+v['byteLength']]
    if k in imgs:
        img=Image.open(io.BytesIO(payload)).convert('RGB');normal='normal' in imgs[k]['name'];img.thumbnail((192,192) if normal else (256,256),Image.Resampling.LANCZOS);buf=io.BytesIO()
        if normal:img.save(buf,format='PNG',optimize=True);imgs[k]['mimeType']='image/png'
        else:img.save(buf,format='JPEG',quality=88,subsampling=0,optimize=True);imgs[k]['mimeType']='image/jpeg'
        payload=buf.getvalue()
    while len(revised)%4:revised.append(0)
    v['byteOffset']=len(revised);v['byteLength']=len(payload);revised.extend(payload)
while len(revised)%4:revised.append(0)
j['buffers'][0]['byteLength']=len(revised);j['asset']['copyright']='WEND Living Atlas original modular architecture; existing authored WEND material textures';j['asset']['extras']={'source':'Original Blender procedural mesh design','LOD':'Map instancing mesh, regional architecture modules','geometry':'Unchanged by this texture packer'}
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((-len(js))%4)
glb=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(revised))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(revised),b'BIN\0')+revised;out.write_bytes(glb)
print(out,len(glb),hashlib.sha256(glb).hexdigest())
