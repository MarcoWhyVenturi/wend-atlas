"""Install the native WEND keep produced by build_fer_keep.py, with provenance.
Usage: python install-asaliy-hall.py PATH/TO/asaliy-council-hall.glb
"""
from pathlib import Path
import json,struct,hashlib,sys
root=Path(__file__).resolve().parents[2];src=Path(sys.argv[1])
dest=root/'public/map/3d/landmarks/asaliy-council-hall.glb'
d=src.read_bytes();n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n])
j['asset']['copyright']='WEND Living Atlas original architecture, Marco Venturi and WEND project'
j['asset']['extras']={'source':'WEND original Asaliy illustration','authoredGeometry':'Warm sandstone five-bay Gothic civic arcade with central rose tracery and blue slate roofs.','canonicalStatus':'Interpretation of the established artwork, not a new lore claim'}
js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4);rest=d[20+n:]
dest.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(js)+len(rest))+struct.pack('<I4s',len(js),b'JSON')+js+rest)
tris=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'])
art=root/'public/map/illustrations/asaliy.webp'
m={'file':dest.name,'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'triangles':tris,'surfaces':len(j['meshes']),'sourceArtwork':'map/illustrations/asaliy.webp','sourceArtworkSha256':hashlib.sha256(art.read_bytes()).hexdigest(),'localOrigin':[0,.086,-.25],'localScale':[1,1,1],'geometry':'Warm sandstone five-bay Gothic civic arcade with central rose tracery and blue slate roofs.'}
(dest.parent/'asaliy-council-hall-manifest.json').write_text(json.dumps(m,indent=2)+'\n')
print(m)
