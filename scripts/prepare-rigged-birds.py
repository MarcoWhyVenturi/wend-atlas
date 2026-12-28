#!/usr/bin/env python3
"""Adapt CC BY 4.0 Vinish.dev birds to WEND's independent study/map LODs.
Keep source rig, all clips and embedded attribution; no authoring claim.
Run with Blender 4.x: blender -b --python scripts/prepare-rigged-birds.py.
"""
import bpy, os, json, struct, math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; OUT=ROOT/'public/map/3d/rigged'
SRC=Path(os.environ.get('WEND_BIRD_SOURCE',str(ROOT.parent/'wend-next-bird-sources')))
BLEND=Path(os.environ.get('WEND_BIRD_BLEND','/tmp/wend-bird-blend')); BLEND.mkdir(parents=True,exist_ok=True)
for name in ('hawk','gull','raven'):
 raw=(SRC/(name+'.glb')).read_bytes(); asset=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])['asset']
 for detail,budget,res in [('study',50000,1536),('map',9000,512)]:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  for a in list(bpy.data.actions):bpy.data.actions.remove(a)
  for im in list(bpy.data.images):
   if im.users==0:bpy.data.images.remove(im)
  bpy.ops.import_scene.gltf(filepath=str(SRC/(name+'.glb')))
  meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];counts=[]
  for o in meshes:o.data.calc_loop_triangles();counts.append(len(o.data.loop_triangles))
  ratio=min(1,budget/sum(counts))
  for o,count in zip(meshes,counts):
   bpy.context.view_layer.objects.active=o
   if ratio<1 and count>100:
    d=o.modifiers.new('WEND triangle budget','DECIMATE');d.ratio=max(ratio,min(1,100/count));d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=d.name)
   for p in o.data.polygons:p.use_smooth=True
   for m in o.data.materials:
    if m:m.use_backface_culling=False
  for im in bpy.data.images:
   w,h=im.size
   if w and h and max(w,h)>res:
    factor=res/max(w,h);im.scale(max(1,round(w*factor)),max(1,round(h*factor)));im.pack()
  bpy.context.scene['Source attribution']=asset['copyright'];bpy.context.scene['WEND adaptations']='Mesh decimation, texture resize, runtime flight behaviour; original rig and animation retained.'
  bpy.ops.object.select_all(action='SELECT')
  if detail=='study':bpy.ops.wm.save_as_mainfile(filepath=str(BLEND/('WEND-'+name+'.blend')))
  path=OUT/(name+'-'+detail+'.glb');bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_materials='EXPORT',export_image_format='JPEG',export_jpeg_quality=86,export_extras=True)
  d=path.read_bytes();n=struct.unpack_from('<I',d,12)[0];g=json.loads(d[20:20+n]);g['asset']['copyright']=asset['copyright']+'; adapted by WEND Atlas';g['asset']['extras']={**asset['extras'],'modifications':'WEND Atlas: optimized triangle counts and texture sizes; runtime flight behaviour.'};js=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode('utf8');js+=b' '*((-len(js))%4);rest=d[20+n:];path.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(js)+len(rest))+struct.pack('<I4s',len(js),b'JSON')+js+rest)
  print('WEND_BIRD',name,detail,'tris',sum(g['accessors'][pr['indices']]['count']//3 for m in g['meshes'] for pr in m['primitives']), 'clips',[a['name'] for a in g['animations']],flush=True)
