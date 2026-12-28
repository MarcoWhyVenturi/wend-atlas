#!/usr/bin/env python3
"""Adapt explicitly CC0 AI-assisted base meshes by Grab3D to WEND's browser LODs.
Source references are in docs/FAUNA-ASSET-PROVENANCE.md. This is an adaptation,
not a claim of authoring the upstream geometry or animation. Blender 4.x.
"""
import bpy, sys, os, math
from pathlib import Path
from mathutils import Vector, Quaternion
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'public/map/3d/rigged';OUT.mkdir(exist_ok=True,parents=True)
SRC=Path(os.environ.get('WEND_FAUNA_SOURCE','/tmp/wend-reference-assets'));BLEND=Path(os.environ.get('WEND_FAUNA_BLEND','/tmp/wend-sculpt'));BLEND.mkdir(exist_ok=True,parents=True)
for source,name in [('arabian','horse'),('stag','stag'),('wolf','wolf')]:
 for detail,budget,res in [('study',50000,1536),('map',10000,768)]:
  bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
  for a in list(bpy.data.actions):bpy.data.actions.remove(a)
  for im in list(bpy.data.images):
   if im.users==0:bpy.data.images.remove(im)
  bpy.ops.import_scene.gltf(filepath=str(SRC/(source+'.glb')))
  meshes=[o for o in bpy.context.scene.objects if o.type=='MESH'];rig=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
  for o in meshes:
   bpy.context.view_layer.objects.active=o
   # Retain original UVs, weights and PBR maps in the optimized surface.
   o.data.calc_loop_triangles();count=len(o.data.loop_triangles)
   d=o.modifiers.new('WEND atlas triangle budget','DECIMATE');d.ratio=min(1,budget/count);d.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=d.name)
   for p in o.data.polygons:p.use_smooth=True
   o.name='WEND '+name+' '+detail
   for m in o.data.materials:
    if m and m.use_nodes:
     b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Metallic'].default_value=0
     for l in list(b.inputs['Metallic'].links):m.node_tree.links.remove(l)
     b.inputs['Roughness'].default_value=.72
     for l in list(b.inputs['Roughness'].links):m.node_tree.links.remove(l)
     m.use_backface_culling=False
  for im in bpy.data.images:
   w,h=im.size
   if w and h and max(w,h)>res:
    factor=res/max(w,h);im.scale(max(1,round(w*factor)),max(1,round(h*factor)));im.pack()
  # WEND-specific original browsing/sniffing clip, authored against source rig.
  # A distributed bend along the neck avoids a single rubber-hinge head joint.
  for tr in rig.animation_data.nla_tracks:tr.mute=True
  rig.animation_data.action=None
  for b in rig.pose.bones:b.matrix_basis.identity();b.rotation_mode='QUATERNION'
  label='sniff' if name=='wolf' else 'browse';act=bpy.data.actions.new(label);rig.animation_data.action=act
  chain=[('neck_01',.28),('neck_02',.22),('neck1',.20),('neck_04',.14),('neck2',.10),('neck_06',.06),('head',-.06)]
  if name=='wolf':chain=[('neck_01',.27),('neck1',.23),('neck2',.14),('head',-.10)]
  for frame in range(1,152,3):
   u=(frame-1)/150;weight=min(1,max(0,(u-.06)/.26),max(0,(.94-u)/.26));weight=weight*weight*(3-2*weight)
   for b in rig.pose.bones:b.rotation_quaternion=Quaternion();b.location=(0,0,0);b.scale=(1,1,1)
   for bn,a in chain:
    b=rig.pose.bones.get(bn)
    if b:
     axis=b.bone.matrix_local.to_quaternion().inverted()@Vector((1,0,0));b.rotation_quaternion=Quaternion(axis,a*weight)
   head=rig.pose.bones.get('head');axis=head.bone.matrix_local.to_quaternion().inverted()@Vector((0,0,1));head.rotation_quaternion=head.rotation_quaternion@Quaternion(axis,math.sin(u*math.pi*6)*weight*.045)
   for b in rig.pose.bones:b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
  rig.animation_data.action=None;track=rig.animation_data.nla_tracks.new();track.name=label;track.strips.new(label,1,act)
  for tr in rig.animation_data.nla_tracks:tr.mute=False
  for b in rig.pose.bones:b.matrix_basis.identity()
  bpy.context.scene.render.fps=30
  # Source actions imported as NLA tracks; export all five approved clips.
  # Retain source positions/rotations and use the runtime for coat variations.
  bpy.ops.object.select_all(action='SELECT')
  if detail=='study':bpy.ops.wm.save_as_mainfile(filepath=str(BLEND/('WEND-'+name+'.blend')))
  bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'-'+detail+'.glb')),export_format='GLB',export_animations=True,export_animation_mode='NLA_TRACKS',export_skins=True,export_materials='EXPORT',export_image_format='JPEG',export_jpeg_quality=87)
  print('WEND_FAUNA',name,detail,sum(len(o.data.polygons) for o in meshes),'actions',[a.name for a in bpy.data.actions],flush=True)
