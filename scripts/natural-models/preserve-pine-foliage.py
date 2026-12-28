import bpy,pathlib,json,collections,random,math,os
from mathutils import Vector,Matrix
root=pathlib.Path(os.environ.get('WEND_NATURAL_SOURCE','wend-polyhaven-source')).resolve()
out=pathlib.Path(os.environ.get('WEND_NATURAL_LOD',str(root.parent/'wend-nature-lod'))).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'pine_sapling_small/pine_sapling_small_1k.gltf'))
trees=sorted([o for o in bpy.context.scene.objects if o.type=='MESH'],key=lambda o:o.name)
def sRGB(x):return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
colors=[(0.24,.38,.17),(0.32,.45,.21),(0.38,.47,.23),(0.27,.36,.18),(0.43,.51,.25)]
materials=[]
m=bpy.data.materials.new('WEND natural needle color');m.diffuse_color=(1,1,1,1);m.use_nodes=True;m.use_backface_culling=False;principled=m.node_tree.nodes.get('Principled BSDF');principled.inputs['Roughness'].default_value=.94;vc=m.node_tree.nodes.new('ShaderNodeVertexColor');vc.layer_name='needleColor';m.node_tree.links.new(vc.outputs['Color'],principled.inputs['Base Color']);materials.append(m)
new=[]
for tno,o in enumerate(trees,1):
 o.data.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4)
 v=o.data.vertices;lo=Vector(tuple(min(a.co[k] for a in v) for k in range(3)));hi=Vector(tuple(max(a.co[k] for a in v) for k in range(3)));origin=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z));span=hi.z-lo.z
 for a in v:a.co=(a.co-origin)/span
 par=list(range(len(v)))
 def find(a):
  while par[a]!=a:par[a]=par[par[a]];a=par[a]
  return a
 for e in o.data.edges:
  a,b=map(find,e.vertices)
  if a!=b:par[b]=a
 groups=collections.defaultdict(list)
 for a in v:groups[find(a.index)].append(a.index)
 counts=collections.Counter(find(p.vertices[0]) for p in o.data.polygons)
 rr=random.Random(51919+tno*437);verts=[];faces=[];mats=[];vcdata=[];canopy=collections.defaultdict(list)
 for k,ids in groups.items():
  f=counts[k]
  if f<6 or f>25:continue
  ps=[v[i].co for i in ids]
  # Exact source needle locations, tip direction and length; merge fine
  # subpixel needle islands into two crossed, tapered 3D needle leaves.
  a=ps[0];b=max(ps,key=lambda p:(p-a).length_squared);a=max(ps,key=lambda p:(p-b).length_squared)
  axis=b-a;length=axis.length
  if length<.005 or length>.095:continue
  d=axis.normalized();mid=(a+b)*.5;key=tuple(math.floor(mid[i]/.085) for i in range(3));canopy[key].extend([a.copy(),b.copy()]);
  if rr.random()>.055:continue
  length=min(.10,max(.020,length*1.28))
  start=mid-d*length*.55;tip=mid+d*length*.55;stem=mid-d*length*.21
  ref=Vector((0,0,1)) if abs(d.z)<.92 else Vector((1,0,0));side=d.cross(ref).normalized();cross=d.cross(side).normalized();w=min(.018,max(.006,length*.20))
  mat=int(rr.random()*len(colors))
  for q in (side,cross):
   n=len(verts);verts.extend([start,stem+q*w,tip,stem-q*w]);faces.extend([(n,n+1,n+2),(n,n+2,n+3)]);mats.extend([mat,mat]);vcdata.extend([(*[sRGB(v) for v in colors[mat]],1)]*4)
 # Compact irregular 3D bundles follow the measured source cluster extents.
 # They preserve a legible foliage silhouette when individual needles are subpixel.
 for key,points in canopy.items():
  if len(points)<12:continue
  center=sum(points,Vector())/len(points)
  lo=Vector(tuple(min(p[k] for p in points) for k in range(3)));hi=Vector(tuple(max(p[k] for p in points) for k in range(3)))
  size=(hi-lo)*.53+Vector((.013,.009,.013))
  n=len(verts)
  # Twelve smooth irregular vertices in a rounded convex canopy bundle.
  phi=(1+math.sqrt(5))/2
  unit=[(-1,phi,0),(1,phi,0),(-1,-phi,0),(1,-phi,0),(0,-1,phi),(0,1,phi),(0,-1,-phi),(0,1,-phi),(phi,0,-1),(phi,0,1),(-phi,0,-1),(-phi,0,1)]
  rot=rr.random()*math.tau;cs,sn=math.cos(rot),math.sin(rot)
  vv=[]
  for v in unit:
   x,y,z=Vector(v).normalized();vv.append(Vector(((x*cs-y*sn)*size.x,(x*sn+y*cs)*size.y,z*size.z))*(.86+rr.random()*.27))
  verts.extend([center+v for v in vv])
  ff=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
  faces.extend([(n+a,n+b,n+c) for a,b,c in ff])
  col=colors[int(rr.random()*len(colors))]
  for q in vv:
   shade=.86+(q.z/max(.001,size.z))*.13
   vcdata.append((*[sRGB(min(1,v*shade)) for v in col],1))
 mesh=bpy.data.meshes.new(f'pine-{tno:02}-needle-geometry');mesh.from_pydata(verts,[],faces);mesh.update()
 for m in materials:mesh.materials.append(m)
 ca=mesh.color_attributes.new('needleColor','FLOAT_COLOR','POINT');ca.data.foreach_set('color',[v for color in vcdata for v in color]);mesh.color_attributes.active_color=ca
 for p in mesh.polygons:p.use_smooth=True
 obj=bpy.data.objects.new(f'pine-{tno:02}-needles',mesh);bpy.context.collection.objects.link(obj);new.append(obj);print('NEEDLES',obj.name,len(faces),flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in new:o.select_set(True)
bpy.context.view_layer.objects.active=new[0]
bpy.ops.export_scene.gltf(filepath=str(out/'nature-needles.glb'),export_format='GLB',use_selection=True,export_yup=True)
