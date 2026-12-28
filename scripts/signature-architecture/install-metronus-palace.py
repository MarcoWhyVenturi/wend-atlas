"""Install the native WEND palace produced by build_metronus_palace.py, with provenance.
Usage: python install-metronus-palace.py PATH/TO/metronus-domed-palace.glb
"""
from pathlib import Path
import json,struct,hashlib,sys
root=Path(__file__).resolve().parents[2];src=Path(sys.argv[1])
dest=root/'public/map/3d/landmarks/metronus-domed-palace.glb'
d=src.read_bytes();n=struct.unpack_from('<I',d,12)[0];j=json.loads(d[20:20+n])
j['asset']['copyright']='WEND Living Atlas original architecture, Marco Venturi and WEND project'
j['asset']['extras']={'source':'WEND original Metronus illustration','authoredGeometry':'Native Blender domed civic palace, semicircular porticoes, terracotta and sandstone','canonicalStatus':'Interpretation of the established artwork, not a new lore claim'}
js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*((-len(js))%4);rest=d[20+n:]
dest.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(js)+len(rest))+struct.pack('<I4s',len(js),b'JSON')+js+rest)
tris=sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'])
art=root/'public/map/illustrations/metronus.webp'
m={'file':dest.name,'bytes':dest.stat().st_size,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'triangles':tris,'surfaces':len(j['meshes']),'sourceArtwork':'map/illustrations/metronus.webp','sourceArtworkSha256':hashlib.sha256(art.read_bytes()).hexdigest(),'localOrigin':[0,.201,-.315],'localScale':[1,1,1],'geometry':'True portico arches, terracotta hip roofs, gold ribbed dome with analytic smooth normals, warm sandstone and planted terraces.'}
(dest.parent/'metronus-domed-palace-manifest.json').write_text(json.dumps(m,indent=2)+'\n')
print(m)
