"""Blender CC0 pine medium LOD from the existing normalized 3D source meshes.
Run blender -b --factory-startup --python this_script -- SOURCE_DIR OUTPUT.
"""
import bpy,sys,pathlib
root=pathlib.Path(sys.argv[sys.argv.index('--')+1]);out=pathlib.Path(sys.argv[sys.argv.index('--')+2]);out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
for file in ['nature-pines.glb','nature-needles.glb']:bpy.ops.import_scene.gltf(filepath=str(root/file))
# Packed source texture paths are restored explicitly if needed before export.
for o in list(bpy.context.scene.objects):
 if o.type!='MESH':continue
 old=len(o.data.polygons);target=1300 if o.name.endswith('bark') else 1500 if o.name.endswith('twig') else 2200
 if old>target:
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  mod=o.modifiers.new('Medium map LOD','DECIMATE');mod.ratio=target/old;bpy.ops.object.modifier_apply(modifier=mod.name)
 o.data.validate(verbose=False);o.data.update();print(o.name,old,'->',len(o.data.polygons),flush=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True)
