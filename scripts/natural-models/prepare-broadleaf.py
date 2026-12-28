import bpy, pathlib, json, numpy as np, math, os
from mathutils import Vector
root=pathlib.Path(os.environ.get('WEND_BROADLEAF_SOURCE','wend-broadleaf-source')).resolve()
p=root/'source/tree_small_02';j=json.loads((p/'tree_small_02_1k.gltf').read_text());b=(p/'tree_small_02.bin').read_bytes()
def acc(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];dt={5126:'<f4',5125:'<u4',5123:'<u2'}[a['componentType']];return np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',np.dtype(dt).itemsize*n),np.dtype(dt).itemsize))
prims=j['meshes'][0]['primitives']
raw=[(acc(q['attributes']['POSITION']),acc(q['attributes']['TEXCOORD_0']),acc(q['indices']).reshape(-1,3)) for q in prims]
trunk=raw[2][0];base=trunk[trunk[:,1]<.09].mean(0);base[1]=trunk[:,1].min();height=raw[1][0][:,1].max()-base[1]
def coords(pos):
 q=(pos-base)/height
 return q[:,[0,2,1]]*np.array([1,-1,1])
bpy.ops.wm.read_factory_settings(use_empty=True)
def texture(name,stem):
 m=bpy.data.materials.new(name);m.use_nodes=True;pr=m.node_tree.nodes.get('Principled BSDF');pr.inputs['Roughness'].default_value=.94
 tex=m.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(p/'textures'/stem));m.node_tree.links.new(tex.outputs['Color'],pr.inputs['Base Color'])
 return m
bark=texture('CC0 tree bark','tree_small_02_diff_1k.jpg')
branch=texture('CC0 branches','tree_small_02_branch_diff_1k.jpg')
leaf=texture('CC0 source leaf surface','tree_small_02_leaves_diff_1k.jpg');leaf.use_backface_culling=False
# Preserve source UVs; merge Blender source triangles and texture maps.
def mesh_obj(name,pos,uv,ix,material):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(coords(pos).tolist(),[],ix.tolist());mesh.update()
 layer=mesh.uv_layers.new(name='UVMap');uvs=uv[ix.reshape(-1)].copy();uvs[:,1]=1-uvs[:,1];layer.data.foreach_set('uv',uvs.reshape(-1))
 for poly in mesh.polygons:poly.use_smooth=True
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material);return obj
def decimate(obj,target):
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 mod=obj.modifiers.new('Runtime mesh budget','DECIMATE');mod.ratio=min(1,target/len(obj.data.polygons));bpy.ops.object.modifier_apply(modifier=mod.name);obj.select_set(False)
 return len(obj.data.polygons)
objects=[]
for idx,name,mt,target in [(2,'broadleaf-trunk',bark,1800),(0,'broadleaf-branches',branch,2600)]:
 o=mesh_obj(name,*raw[idx],mt);print(name,'triangles',decimate(o,target),flush=True);objects.append(o)
pos,uv,ix=raw[1];n=len(pos)
# Connected-component labeling via vectorized minimum propagation along source edges.
labels=np.arange(n,dtype=np.int32);edges=np.concatenate((ix[:,[0,1]],ix[:,[1,2]],ix[:,[0,2]]),axis=0)
a=edges[:,0];c=edges[:,1]
for step in range(40):
 previous=labels.copy();np.minimum.at(labels,a,labels[c]);np.minimum.at(labels,c,labels[a]);labels=labels[labels];labels=labels[labels]
 if np.array_equal(labels,previous):break
print('leaf islands converged',step,flush=True)
roots=labels[ix[:,0]];unique,inverse,counts=np.unique(roots,return_inverse=True,return_counts=True)
# Rebuild the original source canopy from thousands of spatially sampled
# source-leaf components. Preserve their exact centers and principal axes;
# use a UV-cutout of one source leaf to retain tip/stem and original texture.
centroid=pos[ix].mean(axis=1);centres=np.zeros((len(unique),3),dtype=np.float64)
for k in range(3):np.add.at(centres[:,k],inverse,centroid[:,k])
centres/=counts[:,None]
valid=np.flatnonzero((counts>=12)&(counts<=30))
rng=np.random.default_rng(20261228)
cell=np.floor((centres[valid]-base)/height/.03).astype(int)
order=rng.permutation(len(valid));keep=[];seen={}
for idx in order:
 k=tuple(cell[idx]);count=seen.get(k,0)
 if count<12:keep.append(valid[idx]);seen[k]=count+1
if len(keep)>6200:keep=list(rng.choice(keep,6200,replace=False))
print('source leaf components',len(valid),'selected',len(keep),flush=True)
# Source diffuse and exact supplied alpha are packed as one RGBA texture.
rgb=bpy.data.images.load(str(p/'textures/tree_small_02_leaves_diff_1k.jpg'))
alpha=bpy.data.images.load(str(p/'textures/tree_small_02_leaves_alpha_1k.png'))
rgba=np.empty(len(rgb.pixels),dtype=np.float32);mask=np.empty(len(alpha.pixels),dtype=np.float32)
rgb.pixels.foreach_get(rgba);alpha.pixels.foreach_get(mask);rgba[3::4]=mask[::4]
packed=bpy.data.images.new('Broadleaf source RGBA',width=rgb.size[0],height=rgb.size[1],alpha=True);packed.pixels.foreach_set(rgba);packed.file_format='PNG';packed.filepath_raw=str(root/'broadleaf-source-rgba.png');packed.save();packed.pack()
pr=leaf.node_tree.nodes.get('Principled BSDF');tex=next(node for node in leaf.node_tree.nodes if node.type=='TEX_IMAGE');tex.image=packed;leaf.node_tree.links.new(tex.outputs['Alpha'],pr.inputs['Alpha']);leaf.blend_method='CLIP';leaf.alpha_threshold=.44
# Component geometry is mapped in native source coordinates before normalization.
order=np.argsort(inverse,kind='stable');offset=np.concatenate(([0],np.cumsum(counts)));verts=[];faces=[];uvs=[]
rect=np.array([[.048,.049],[.203,.049],[.203,.157],[.048,.157]])
for index in keep:
 f=ix[order[offset[index]:offset[index+1]]];vp=pos[np.unique(f)]
 center=vp.mean(0);q=vp-center
 _,_,basis=np.linalg.svd(q,full_matrices=False);axis=basis[0];side=basis[1]
 # At miniature map scale use opaque visible leaf clusters rather than
 # subpixel foliage: enlargement compensates for source leaf sampling.
 l=max(.085,min(.30,np.ptp(q@axis)*3.5));w=max(.052,min(.20,np.ptp(q@side)*3.5))
 v=len(verts);verts.extend([center-axis*l*.5-side*w*.5,center+axis*l*.5-side*w*.5,center+axis*l*.5+side*w*.5,center-axis*l*.5+side*w*.5]);uvs.extend(rect);faces.extend([(v,v+1,v+2),(v,v+2,v+3)])
obj=mesh_obj('broadleaf-foliage',np.asarray(verts),np.asarray(uvs),np.asarray(faces,dtype=np.int32),leaf);objects.append(obj)
print('selected leaf planes',len(keep),'triangles',len(faces),flush=True)
# Thumbnail-size leaves use actual texture-mapped source geometry, not flat camera-facing sprites.
for o in bpy.data.objects:o.select_set(o in objects)
bpy.context.view_layer.objects.active=objects[0]
bpy.ops.export_scene.gltf(filepath=str(root/'nature-broadleaf-v3.glb'),export_format='GLB',use_selection=True,export_yup=True)
# Keep native editable source-derived runtime geometry in Blender.
for im in bpy.data.images:
 if im.source=='FILE':
  try:im.pack()
  except:pass
bpy.ops.wm.save_as_mainfile(filepath=str(root/'WEND-Broadleaf-LOD-v3.blend'))
print('ASSET COMPLETE',flush=True)


