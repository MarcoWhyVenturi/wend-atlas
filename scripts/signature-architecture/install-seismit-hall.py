"""Install the native WEND hall produced by build_seismit_hall.py, with provenance.
Usage: python install-seismit-hall.py PATH/TO/seismit-merchant-hall.glb
"""
from pathlib import Path
import json,struct,hashlib,sys
root=Path(__file__).resolve().parents[2];src=Path(sys.argv[1])
dest=root/'public/map/3d/landmarks/seismit-merchant-hall.glb'
d=src.read_bytes();n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n])
j['asset']['copyright']='WEND Living Atlas original architecture, Marco Venturi and WEND project'
j['asset']['extras']={'source':'WEND original Seismit illustration','authoredGeometry':'Native Blender merchant arcade, real open arches and material batches','canonicalStatus':'Interpretation of the established artwork, not a new lore claim'}
js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4);rest=d[20+n:]
dest.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(js)+len(rest))+struct.pack('<I4s',len(js),b'JSON')+js+rest)
tris=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'])
art=root/'public/map/illustrations/seismit.webp'
m={'file':dest.name,'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'triangles':tris,'surfaces':len(j['meshes']),'sourceArtwork':'map/illustrations/seismit.webp','sourceArtworkSha256':hashlib.sha256(art.read_bytes()).hexdigest(),'localOrigin':[0,.096,-.355],'localScale':[1,1,1],'geometry':'Three true pointed arcade openings on each long facade, two on each side; three sculpted guild textiles; warm glass, timber stalls, slate roofs, climbing ivy and potted foliage.'}
(dest.parent/'seismit-merchant-hall-manifest.json').write_text(json.dumps(m,indent=2)+'\n')
print(m)
