import bpy,bmesh,pathlib,json,os
from mathutils import Vector,Matrix
r=pathlib.Path(os.environ.get('WEND_NATURAL_SOURCE','wend-polyhaven-source')).resolve()
out=pathlib.Path(os.environ.get('WEND_NATURAL_LOD',str(r.parent/'wend-nature-lod'))).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(r/'boulder_01/boulder_01_1k.gltf'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
o.data.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4)
lo=Vector(tuple(min(v.co[k] for v in o.data.vertices) for k in range(3)));hi=Vector(tuple(max(v.co[k] for v in o.data.vertices) for k in range(3)));origin=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z));span=max(hi.x-lo.x,hi.y-lo.y)
for v in o.data.vertices:v.co=(v.co-origin)/span
bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00008);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free();o.data.update()
print('WELDED',len(o.data.vertices),len(o.data.polygons),flush=True)
bpy.context.view_layer.objects.active=o
m=o.modifiers.new('WEND map detail','DECIMATE');m.ratio=1100/len(o.data.polygons);m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=m.name)
o.name='boulder';o.data.name='boulder-geometry';n=len(o.data.polygons);print('LOD',n,flush=True)
bpy.ops.export_scene.gltf(filepath=str(out/'nature-boulder.glb'),export_format='GLB',export_yup=True)
j=json.loads((out/'manifest.json').read_text());j[0]['triangles']=n;(out/'manifest.json').write_text(json.dumps(j,indent=2))
