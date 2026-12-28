import bpy, pathlib, json, math, collections, os
from mathutils import Vector, Matrix
ROOT=pathlib.Path(os.environ.get('WEND_NATURAL_SOURCE','wend-polyhaven-source')).resolve()
OUT=pathlib.Path(os.environ.get('WEND_NATURAL_LOD',str(ROOT.parent/'wend-nature-lod'))).resolve();OUT.mkdir(exist_ok=True)
catalog=[]
def fresh(): bpy.ops.wm.read_factory_settings(use_empty=True)
def source(item):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=str(ROOT/item/(item+'_1k.gltf')));return [o for o in bpy.data.objects if o not in before and o.type=='MESH']
def normalize(obj,axis='width'):
    # Canonical glTF ground origin and shared physical proportions. Preserve UVs.
    obj.data.transform(obj.matrix_world)
    obj.parent=None;obj.matrix_world=Matrix.Identity(4)
    lo=Vector(tuple(min(v.co[k] for v in obj.data.vertices) for k in range(3)))
    hi=Vector(tuple(max(v.co[k] for v in obj.data.vertices) for k in range(3)))
    origin=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z))
    span=max(hi.x-lo.x,hi.y-lo.y) if axis=='width' else hi.z-lo.z
    for v in obj.data.vertices:v.co=(v.co-origin)/span
    obj.data.update()
    return [float(v) for v in hi-lo]
def decimate(obj,target):
    count=len(obj.data.polygons)
    if count>target:
      bpy.context.view_layer.objects.active=obj
      mod=obj.modifiers.new('WEND Browser LOD','DECIMATE');mod.decimate_type='COLLAPSE';mod.ratio=target/count;mod.use_collapse_triangulate=True
      bpy.ops.object.modifier_apply(modifier=mod.name)
    return len(obj.data.polygons)
def export(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    path=OUT/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_image_format='AUTO',export_normals=True,export_tangents=False)
    return path.stat().st_size
def record(o,source_id,name,n,original,bounds,kind):
    catalog.append(dict(source=source_id,node=name,triangles=n,sourceTriangles=original,bounds=bounds,kind=kind))
for item in ['boulder_01','rock_moss_set_01','coastal_cliff_01']:
    fresh();obs=sorted(source(item),key=lambda o:o.name)
    normalized=[]
    for i,o in enumerate(obs):
        orig=len(o.data.polygons)
        b=normalize(o);name='boulder' if item=='boulder_01' else 'cliff' if item=='coastal_cliff_01' else f'moss-rock-{i+1:02}'
        o.name=name;o.data.name=name+'-geometry'
        # Brown/gray stone albedo and exact source UVs; near-scale LOD uses less than two thousand faces.
        target=3800 if item=='coastal_cliff_01' else 1100 if item=='boulder_01' else 580
        count=decimate(o,target);record(o,item,name,count,orig,b,'rock' if item!='coastal_cliff_01' else 'cliff');normalized.append(o)
        print('LOD',name,orig,count,b,flush=True)
    byte=export(normalized,'nature-'+('moss' if item=='rock_moss_set_01' else 'cliff' if item=='coastal_cliff_01' else 'boulder'))
    print('EXPORTED',item,byte,flush=True)
# The source JPEG-encoded glTF omitted the alpha channel from the needles.
# Pack the official separate mask into official diffuse to restore cutout PBR foliage.
fresh();trees=sorted(source('pine_sapling_small'),key=lambda o:o.name)
twig_mat=next(m for m in bpy.data.materials if 'twig' in m.name)
img=bpy.data.images.load(str(ROOT/'pine_sapling_small/textures/wend-twig-rgba.png'),check_existing=True)
# Find the actual main albedo node; replace JPEG with source RGB + separate alpha.
for node in twig_mat.node_tree.nodes:
    if node.type=='TEX_IMAGE' and node.image and 'twig_diff' in node.image.name:
      node.image=img;principled=next(n for n in twig_mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
      twig_mat.node_tree.links.new(node.outputs['Alpha'],principled.inputs['Alpha']);break
if hasattr(twig_mat,'surface_render_method'):twig_mat.surface_render_method='DITHERED'
else:twig_mat.blend_method='CLIP';twig_mat.alpha_threshold=.42
outtrees=[]
for i,t in enumerate(trees):
    orig=len(t.data.polygons);b=normalize(t,'height')
    t.name=f'pine-{i+1:02}'
    bpy.ops.object.select_all(action='DESELECT');t.select_set(True);bpy.context.view_layer.objects.active=t
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='MATERIAL');bpy.ops.object.mode_set(mode='OBJECT')
    components=[o for o in bpy.context.selected_objects if o.type=='MESH']
    nsum=0
    for o in components:
      is_twig=any('twig' in s.material.name for s in o.material_slots if s.material)
      # Blender separation can retain unused material slots; examine actual polygon materials.
      is_twig=any('twig' in o.material_slots[p.material_index].material.name for p in o.data.polygons if o.material_slots[p.material_index].material)
      o.name=f'pine-{i+1:02}-'+('twig' if is_twig else 'bark')
      n=decimate(o,3800 if is_twig else 500);nsum+=n;outtrees.append(o)
      print('TREE',o.name,n,flush=True)
    record(t,'pine_sapling_small',f'pine-{i+1:02}',nsum,orig,b,'tree')
print('EXPORTED pines',export(outtrees,'nature-pines'),flush=True)
(OUT/'manifest.json').write_text(json.dumps(catalog,indent=2))
