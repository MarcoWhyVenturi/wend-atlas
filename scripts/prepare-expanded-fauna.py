"""Optimize the four licensed wildlife rigs, preserving skin weights and native clips.
Run Blender 3.0+ in background with WEND_FAUNA_SOURCE pointing at the four
original *.glb files listed in docs/FAUNA-ASSET-PROVENANCE.md.
"""
from pathlib import Path
import os,bpy
root=Path(__file__).resolve().parents[1]
src=Path(os.environ.get('WEND_FAUNA_SOURCE',str(root/'_source-fauna')))
out=root/'public/map/3d/rigged'
for slug,name in [('wild-boar','boar'),('dromedary-camel','camel'),('grizzly-bear','bear'),('snow-leopard','snowcat')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src/(slug+'.glb')))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for detail,budget,res in [('study',35000,1024),('map',8000,512)]:
        for o in meshes:
            bpy.context.view_layer.objects.active=o
            o.select_set(True)
            o.data.calc_loop_triangles();count=len(o.data.loop_triangles)
            d=o.modifiers.new('WEND limited triangle mesh','DECIMATE');d.ratio=min(1,budget/count);d.use_collapse_triangulate=True
            bpy.ops.object.modifier_apply(modifier=d.name)
            for p in o.data.polygons:p.use_smooth=True
            o.name='WEND '+name+' '+detail
            for m in o.data.materials:
                if not m or not m.use_nodes:continue
                b=m.node_tree.nodes.get('Principled BSDF')
                if b:
                    for prop,val in [('Metallic',0),('Roughness',.8)]:
                        for l in list(b.inputs[prop].links):m.node_tree.links.remove(l)
                        b.inputs[prop].default_value=val
                m.use_backface_culling=False
        for im in bpy.data.images:
            w,h=im.size
            if w and h and max(w,h)>res:
                f=res/max(w,h);im.scale(max(1,round(w*f)),max(1,round(h*f)));im.pack()
        bpy.ops.object.select_all(action='SELECT')
        opts={k.identifier for k in bpy.ops.export_scene.gltf.get_rna_type().properties}
        args=dict(filepath=str(out/(name+'-'+detail+'.glb')),export_format='GLB',export_copyright='CC0 source geometry, rig and movements by Grab3D; mesh and texture adaptation for WEND',export_animations=True,export_skins=True,export_materials='EXPORT',export_image_format='JPEG')
        if 'export_animation_mode' in opts:args['export_animation_mode']='NLA_TRACKS'
        if 'export_nla_strips' in opts:args['export_nla_strips']=True
        if 'export_jpeg_quality' in opts:args['export_jpeg_quality']=87
        bpy.ops.export_scene.gltf(**args)
        print('WEND expanded fauna',name,detail,sum(len(o.data.polygons) for o in meshes),len(rig.pose.bones),[a.name for a in bpy.data.actions],flush=True)
