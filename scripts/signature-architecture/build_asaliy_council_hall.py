"""Native original WEND Asaliy Council Hall based on established atlas artwork."""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_ASALIY_OUT','wend-asaliy-council-hall-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(71731)
bpy.ops.wm.read_factory_settings(use_empty=True)
# The geometry is built from editable per-surface mesh batches, keeping the
# same units and origin as the native cathedral component.
meshes=defaultdict(lambda:[[],[],[]])
def bl(p):return (p[0],-p[2],p[1])
def face(mat,ps):
 verts,faces,uv=meshes[mat];start=len(verts);verts.extend(map(bl,ps));faces.append(tuple(range(start,start+len(ps))))
 # Project the material at world scale, even on vertical or sloping masonry.
 a,b,c=map(Vector,ps[:3]);n=(b-a).cross(c-a);ax=max(range(3),key=lambda i:abs(n[i]));tile=.23 if mat.startswith('stone') else .14 if mat.startswith('slate') else .20
 for q in ps:
  coords=(q[2],q[1]) if ax==0 else (q[0],q[2]) if ax==1 else (q[0],q[1]);uv.append((coords[0]/tile,coords[1]/tile))
def prism(mat,points,y0,y1):
 # clockwise/CCW polygon on ground, with explicit caps.
 a=[(x,y0,z) for x,z in points];b=[(x,y1,z) for x,z in points]
 face(mat,a);face(mat,list(reversed(b)))
 for i in range(len(a)):j=(i+1)%len(a);face(mat,[a[i],b[i],b[j],a[j]])
def block(mat,x,y,z,w,h,d,ch=.0):
 w2=w/2;d2=d/2;c=min(ch,w2*.45,d2*.45)
 pts=[(-w2,-d2),(w2,-d2),(w2,d2),(-w2,d2)] if c<=0 else [(-w2+c,-d2),(w2-c,-d2),(w2,-d2+c),(w2,d2-c),(w2-c,d2),(-w2+c,d2),(-w2,d2-c),(-w2,-d2+c)]
 prism(mat,[(x+a,z+b) for a,b in pts],y,y+h)
def cyl(mat,x,y,z,r0,h,r1=None,n=12):
 r1=r0 if r1 is None else r1
 a=[(x+r0*math.cos(t*math.tau/n),y,z+r0*math.sin(t*math.tau/n)) for t in range(n)];b=[(x+r1*math.cos(t*math.tau/n),y+h,z+r1*math.sin(t*math.tau/n)) for t in range(n)]
 face(mat,a);face(mat,list(reversed(b)))
 for i in range(n):j=(i+1)%n;face(mat,[a[i],b[i],b[j],a[j]])
def rod(mat,a,b,rad,n=8):
 a=Vector(a);b=Vector(b);axis=(b-a).normalized();u=axis.cross(Vector((0,1,0)))
 if u.length<.001:u=axis.cross(Vector((1,0,0)))
 u.normalize();v=axis.cross(u).normalized()
 p=[a+(u*math.cos(t*math.tau/n)+v*math.sin(t*math.tau/n))*rad for t in range(n)]
 q=[b+(u*math.cos(t*math.tau/n)+v*math.sin(t*math.tau/n))*rad for t in range(n)]
 for i in range(n):j=(i+1)%n;face(mat,[p[i],q[i],q[j],p[j]])
 face(mat,p);face(mat,list(reversed(q)))
def orient(cx,y,cz,ang,u,v,d=0):
 return (cx+u*math.cos(ang)+d*math.sin(ang),y+v,cz-u*math.sin(ang)+d*math.cos(ang))
def arch(w,h,n=10):
 r0=w/2;spring=h*.60;points=[(-r0,0),(-r0,spring)]
 for k in range(1,n+1):
  a=math.pi-k/n*math.pi/3;points.append((r0+2*r0*math.cos(a),spring+(h-spring)*math.sin(a)/math.sin(2*math.pi/3)))
 points[-1]=(0,h)
 points.extend([(-x,y) for x,y in list(reversed(points[1:-1]))]);points.append((r0,0));return points
def arch_panel(cx,y,cz,w,h,ang,mat='recess',depth=0):
 pts=arch(w,h);face(mat,[orient(cx,y,cz,ang,x,v,depth) for x,v in pts])
def archivolt(cx,y,cz,w,h,ang,thick,mat,depth=.001):
 a=arch(w+2*thick,h+thick);b=arch(w,h)
 for i in range(len(a)-1):
  j=i+1;p=[orient(cx,y,cz,ang,*a[i],depth),orient(cx,y,cz,ang,*a[j],depth),orient(cx,y,cz,ang,*b[j],depth),orient(cx,y,cz,ang,*b[i],depth)]
  face(mat,p); # raised archivolt front
  q=[orient(cx,y,cz,ang,*a[i],depth-.009),orient(cx,y,cz,ang,*a[j],depth-.009),p[1],p[0]];face(mat,q)
  face(mat,[p[3],p[2],orient(cx,y,cz,ang,*b[j],depth-.009),orient(cx,y,cz,ang,*b[i],depth-.009)])
def window(cx,y,cz,w,h,ang,rich=True):
 arch_panel(cx,y,cz,w,h,ang,'recess',.001);arch_panel(cx,y+.006,cz,w*.73,h*.89,ang,'glass-blue' if rich else 'glass-amber',.003)
 archivolt(cx,y,cz,w,h,ang,.005,'stone-trim',.011);archivolt(cx,y-.002,cz,w+.011,h+.007,ang,.0035,'stone-shadow',.007)
 if True:
  rod('stone-trim',orient(cx,y,cz,ang,0,.012,.014),orient(cx,y,cz,ang,0,h*.86,.014),.0023,6)
  rod('stone-trim',orient(cx,y,cz,ang,-w*.32,h*.51,.014),orient(cx,y,cz,ang,w*.32,h*.51,.014),.0019,6)
  for s in [-1,1]:
   rod('stone-trim',orient(cx,y,cz,ang,s*w*.2,h*.55,.014),orient(cx,y,cz,ang,0,h*.82,.014),.0016,6)
 # sill with gothic projection
 a=orient(cx,y,cz,ang,0,-.006,.008); # universal small rectangular projection
 pts=[orient(cx,y,cz,ang,u,v,d) for u,v,d in [(-w*.65,-.010,0),(w*.65,-.010,0),(w*.65,-.010,.021),(-w*.65,-.010,.021)]]
 face('stone-trim',pts);face('stone-shadow',[pts[3],pts[2],orient(cx,y,cz,ang,w*.65,-.018,.021),orient(cx,y,cz,ang,-w*.65,-.018,.021)])
def gable_roof(x,z,base,w,d,rise,angle=0,tiles=True):
 def pt(u,v,q):return orient(x,base,z,angle,u,v,q)
 for s in [-1,1]:
  face('slate',[pt(0,rise,-d/2),pt(s*w/2,0,-d/2),pt(s*w/2,0,d/2),pt(0,rise,d/2)])
  if tiles:
   nx=9;nz=16
   for i in range(nx):
    t0=i/nx;t1=(i+.88)/nx
    for j in range(nz):
     z0=-d/2+(j+(i%2)*.25)*d/nz;z1=min(d/2,z0+d/nz*.91)
     if z1<=z0:continue
     face('slate-light' if r.random()<.19 else 'slate-dark' if r.random()<.23 else 'slate',[pt(s*w/2*t0,rise*(1-t0)+.0017,z0),pt(s*w/2*t1,rise*(1-t1)+.0017,z0),pt(s*w/2*t1,rise*(1-t1)+.0017,z1),pt(s*w/2*t0,rise*(1-t0)+.0017,z1)])
 for q in [-d/2,d/2]:face('stone',[pt(-w/2,0,q),pt(w/2,0,q),pt(0,rise,q)])
 rod('metal',pt(0,rise+.006,-d/2-.006),pt(0,rise+.006,d/2+.006),.003,8)
def pier(x,z,y,h,w=.045):
 block('stone-shadow',x,y,z,w*1.3,.022,w*1.3,.007);block('stone-trim',x,y+.022,z,w*1.15,.011,w*1.15,.005)
 block('stone',x,y+.033,z,w,h-.044,w,.006);block('stone-trim',x,y+h-.013,z,w*1.18,.016,w*1.18,.005)
def pinnacle(x,z,base,h,r0=.023):
 cyl('stone-trim',x,base,z,r0*1.25,.012,r0,8);cyl('stone',x,base+.012,z,r0,h*.44,r0*.82,8);cyl('stone-trim',x,base+.012+h*.44,z,r0*1.04,.008,r0,8)
 cyl('slate-dark',x,base+.02+h*.44,z,r0,h*.55,.0017,8);rod('metal',(x,base+h+.015,z),(x,base+h+.034,z),.0018,6)
def flying(x,z,side,y0,y1):
 # True curved brace, integrated with the exterior pier and upper nave wall.
 points=[]
 for i in range(8):
  t=i/7;points.append((side*(x-.083*t),y0+(y1-y0)*t+.024*math.sin(t*math.pi),z))
 for i in range(7):rod('stone-trim',points[i],points[i+1],.009,8)
 for i in range(6):
  a=points[i];b=points[i+1];rod('stone-shadow',(a[0],a[1]-.007,a[2]),(b[0],b[1]-.007,b[2]),.006,6)
def portal(cx,y,cz,w,h,ang):
 arch_panel(cx,y,cz,w,h,ang,'recess',.001);arch_panel(cx,y+.007,cz,w*.78,h*.83,ang,'wood',.003)
 for k in range(7):
  u=(k-3)*w*.10;rod('metal',orient(cx,y,cz,ang,u,.009,.005),orient(cx,y,cz,ang,u,h*.58,.005),.0015,6)
 for i in range(3):archivolt(cx,y-.003,cz,w+i*.014,h+i*.009,ang,.007,'stone-trim' if i!=1 else 'stone-shadow',.014-i*.003)
 for side in [-1,1]:
  a=orient(cx,y,cz,ang,side*w*.72,.02,.018);b=orient(cx,y,cz,ang,side*w*.72,h*.61,.018);rod('stone-trim',a,b,.006,8)
def rose(cx,y,cz,r0,ang):
 for i in range(16):
  a0=i*math.tau/16+.015;a1=(i+1)*math.tau/16-.015
  face('glass-amber' if i%3==0 else 'glass-blue',[orient(cx,y,cz,ang,0,0,.005),orient(cx,y,cz,ang,r0*math.cos(a0),r0*math.sin(a0),.005),orient(cx,y,cz,ang,r0*math.cos(a1),r0*math.sin(a1),.005)])
  rod('stone-trim',orient(cx,y,cz,ang,0,0,.014),orient(cx,y,cz,ang,r0*math.cos(a0),r0*math.sin(a0),.014),.0026,6)
  a1=(i+1)*math.tau/16
  rod('stone-trim',orient(cx,y,cz,ang,r0*math.cos(a0),r0*math.sin(a0),.014),orient(cx,y,cz,ang,r0*math.cos(a1),r0*math.sin(a1),.014),.0042,8)

# Sunlit civic council hall; open five-bay Gothic loggia, central rose tracery
# and steep blue slate roof, directly following the Asaliy illustration.
W=.552;D=.302;front=.139;back=-.139
block('stone-shadow',0,0,0,W+.020,.012,D+.019,.008);block('stone-trim',0,.012,0,W+.012,.013,D+.011,.005)
for i in range(12):
 for j in range(6):
  block('stone-trim' if (i*3+j)%6==0 else 'stone',-.252+i*.046,.025,-.123+j*.049,.043,.005,.046,.002)
def opened_arch(x,z,ang,w,h,y,wallTop,depth):
 pts=arch(w,h,12)
 for j in range(len(pts)-1):
  u,v=pts[j];a,b=pts[j+1]
  if abs(u-a)<.000001:continue
  f=[orient(x,y,z,ang,u,v,0),orient(x,y,z,ang,a,b,0),orient(x,y,z,ang,a,wallTop-y,0),orient(x,y,z,ang,u,wallTop-y,0)]
  q=[orient(x,y,z,ang,u,v,-depth),orient(x,y,z,ang,a,b,-depth),orient(x,y,z,ang,a,wallTop-y,-depth),orient(x,y,z,ang,u,wallTop-y,-depth)]
  face('stone',f);face('stone-shadow',list(reversed(q)));face('stone-shadow',[f[0],f[1],q[1],q[0]])
 for i in range(2):archivolt(x,y,z,w+i*.011,h+i*.005,ang,.004,'stone-trim' if i==0 else 'stone-shadow',.006-i*.002)
for x in [-.214,-.107,0,.107,.214]:opened_arch(x,front,0,.082,.141 if x else .168,.03,.226,.044)
for x in [-.267,-.160,-.054,.054,.160,.267]:
 block('stone',x,.030,front-.010,.030,.186,.035,.003);pier(x,front,.029,.192,.020)
 for yy in [.045,.179,.208]:block('stone-trim',x,yy,front,.026,.008,.025,.002)
# Broad recessed lower arcade, with interior windowed council chamber.
block('stone',0,.030,-.028,.527,.186,.210,.006)
for x in [-.213,-.107,0,.107,.213]:window(x,.055,.080,.031,.093,0,False)
block('stone-shadow',0,.226,0,.559,.015,.303,.005);block('stone-trim',0,.241,0,.565,.010,.312,.003)
# Upper wings have real carved clerestory windows below blue slate roof.
for side in [-1,1]:
 x=side*.174;block('stone',x,.251,-.007,.192,.072,.267,.004)
 for j in range(4):
  window(x+(j-1.5)*.044,.259,.128,.020,.049,0,False)
  window(x+(j-1.5)*.044,.259,-.143,.020,.049,math.pi,False)
 gable_roof(x,-.007,.323,.284,.204,.069,math.pi/2,True)
# Distinct central projected gable with high tracery group and carved
# trefoil oculus. Interior full-height glass occupies the source's center.
block('stone',0,.252,-.004,.153,.128,.296,.005)
gable_roof(0,.001,.380,.183,.323,.115,0,True)
for side in [-1,1]:
 rod('stone-trim',(side*.084,.380,.167),(0,.49,.167),.0045,7)
 window(side*.035,.290,.152,.030,.071,0,False)
window(0,.275,.152,.037,.092,0,False)
rose(0,.406,.151,.026,0)
for x in [-.082,.082]:
 pier(x,.157,.221,.178,.025);pinnacle(x,.160,.390,.072,.012)
for x in [-.254,.254]:
 pier(x,front,.214,.114,.027);pinnacle(x,front,.318,.081,.013)
# Back buttresses and windows give 360-degree studio orientation.
for x in [-.246,-.14,0,.14,.246]:
 pier(x,back,.030,.205,.020)
for x in [-.210,-.107,0,.107,.210]:window(x,.057,back,.029,.093,math.pi,False)
for x in [-.276,.276]:
 for z in [-.083,.04]:window(x,.065,z,.032,.100,math.copysign(math.pi/2,x),False)
# Sweeping entrance steps and flower planters, the formal civic forecourt.
for j in range(5):block('stone-trim' if j%2 else 'stone',0,j*.005,.181-j*.009,.495,.006,.019,.002)
for side in [-1,1]:
 x=side*.235;z=.173
 block('stone-shadow',x,.01,z,.068,.016,.045,.004);block('stone-trim',x,.026,z,.064,.005,.041,.003)
 for i in range(22):
  a=r.random()*math.tau;rad=.006+r.random()*.022;xx=x+math.cos(a)*rad;zz=z+math.sin(a)*rad*.65;yy=.031+r.random()*.018
  for j in range(3):face(r.choice(['leaf','leaf-light','flower']),[(xx,yy,zz),(xx+.005,yy+.004,zz+.002),(xx+.010,yy,zz+.004),(xx+.005,yy-.003,zz+.006)])
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055),'leaf':(.12,.22,.07),'leaf-light':(.24,.31,.10),'flower':(.84,.82,.66)}
textures=pathlib.Path(os.environ.get('WEND_ASALIY_TEXTURES',str(P/'textures')))
def material(name):
 m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;pr=n.get('Principled BSDF');pr.inputs['Base Color'].default_value=(*colors[name],1);pr.inputs['Roughness'].default_value=.87
 if name.startswith('stone') or name.startswith('slate') or name=='wood':
  key='stone' if name.startswith('stone') else 'slate' if name.startswith('slate') else 'wood'
  p=next(iter(textures.glob(name+'-albedo.*')),None)
  if p:
   tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(p),check_existing=True);tex.image.pack();mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.78;mix.inputs[1].default_value=(*colors[name],1);m.node_tree.links.new(tex.outputs['Color'],mix.inputs[2]);m.node_tree.links.new(mix.outputs['Color'],pr.inputs['Base Color'])
   # GLTF cannot export arbitrary mix nodes; the source texture is already
   # tinted in the prepared material sheet, so attach it directly for export.
   m.node_tree.links.new(tex.outputs['Color'],pr.inputs['Base Color'])
  bumpfile=next(iter(textures.glob(key+'-normal.*')),None)
  if bumpfile:
   tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(bumpfile),check_existing=True);tex.image.colorspace_settings.name='Non-Color';tex.image.pack();bump=n.new('ShaderNodeNormalMap');bump.inputs['Strength'].default_value=.72;m.node_tree.links.new(tex.outputs['Color'],bump.inputs['Color']);m.node_tree.links.new(bump.outputs['Normal'],pr.inputs['Normal'])
 if name.startswith('glass'):
  pr.inputs['Roughness'].default_value=.38;pr.inputs['Emission Color'].default_value=(*colors[name],1);pr.inputs['Emission Strength'].default_value=.13
 if name=='metal':pr.inputs['Metallic'].default_value=.65;pr.inputs['Roughness'].default_value=.38
 return m
total=0
for name,(verts,faces,uvs) in meshes.items():
 # create mesh and use face-aligned material UVs, no disconnected object spam.
 mesh=bpy.data.meshes.new('Asaliy Council Hall · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('asaliy-council-hall-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'asaliy-council-hall.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Asaliy-Council-Hall.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1100;s.render.resolution_y=850;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.10,.12,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.23))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.23))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=1.05;s.camera=c;s.render.filepath=str(P/'asaliy-council-hall-review.png');bpy.ops.render.render(write_still=True)
