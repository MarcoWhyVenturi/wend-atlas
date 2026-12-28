"""Native original WEND Karve Winter Hall based on established atlas artwork."""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_KARVE_OUT','wend-karve-winter-hall-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(73451)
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

# Northern stone great-hall and fortress church from Karve Lattun's own art.
# Dark slate, wind-swept irregular snow, pointed glass and severe tall spires.
W=.482;D=.35;front=.152;back=-.152
block('stone-shadow',0,0,0,W+.016,.017,D+.014,.009);block('stone-trim',0,.017,0,W,.014,D,.005)
block('stone',0,.031,-.012,.224,.254,.330,.008)
# Snowy shallow transept and lower side aisles.
for s in [-1,1]:
 x=s*.158
 block('stone',x,.031,-.011,.113,.174,.291,.005)
 for z in [-.100,-.019,.062]:window(s*.217,.063,z,.031,.086,s*math.pi/2,False)
 gable_roof(x,-.011,.205,.136,.302,.078,0,True)
# Main nave with tall Gothic gable and real metal ridge.
gable_roof(0,-.012,.285,.247,.356,.180,0,True)
for side in [-1,1]:
 rod('stone-trim',(side*.122,.285,front+.012),(0,.462,front+.012),.005,7)
 # Wind-swept continuous snow drapes from the ridge to an irregular edge.
 # A few millimeters above the actual raised tiles prevents coplanar flicker.
 def roofPt(t,z):return (side*.124*t,.285+.180*(1-t)+.007+(.0012*math.sin(z*34)),z)
 for j in range(44):
  z0=-.188+j*.008;z1=z0+.008
  def edge(z):return (.47 if side==1 else .36)+.13*math.sin(z*36+side)+.08*math.sin(z*81)+.035*math.sin(z*127)
  a=max(.16,min(.78,edge(z0)));b=max(.16,min(.78,edge(z1)))
  face('snow',[roofPt(.008,z0),roofPt(a,z0),roofPt(b,z1),roofPt(.008,z1)])
  q=roofPt(a,z0);r0=roofPt(b,z1);face('snow',[q,r0,(r0[0],r0[1]-.004,r0[2]),(q[0],q[1]-.004,q[2])])
 # A thinner continuous frost sheet on the side aisles.
 for j in range(32):
  z0=-.152+j*.009;z1=z0+.009;x=side*.158
  for s2 in [-1,1]:
   a=.28+.09*math.sin(z0*33+side+s2);b=.28+.09*math.sin(z1*33+side+s2)
   def ap(t,z):return (x+s2*.068*t,.205+.078*(1-t)+.006,z)
   face('snow',[ap(0,z0),ap(a,z0),ap(b,z1),ap(0,z1)])
# Tall front lancet, complete sculpted quatrefoil and golden mullions.
window(0,.267,front+.015,.064,.119,0,False)
rose(0,.405,front+.016,.021,0)
for s in [-1,1]:window(s*.055,.220,front+.014,.025,.059,0,False)
# Genuine deeply recessed large Gothic door, stone ring and deep side portal.
portal(0,.031,front+.018,.090,.162,0)
for s in [-1,1]:pier(s*.073,front+.017,.028,.221,.025)
# Four narrow belfries define the character of the northern silhouette.
def belfry(x,z,h):
 block('stone-shadow',x,0,z,.083,.022,.080,.005);block('stone',x,.022,z,.072,h-.022,.073,.005)
 for yy in [.118,.224,h-.049]:block('stone-trim',x,yy,z,.078,.008,.079,.002)
 for ang in [0,math.pi,math.pi/2,-math.pi/2]:
  xx=x+math.sin(ang)*.037;zz=z+math.cos(ang)*.037;window(xx,h-.109,zz,.023,.069,ang,False)
 block('stone-shadow',x,h,z,.086,.015,.085,.003);block('stone-trim',x,h+.015,z,.089,.010,.089,.002)
 # Pyramid composed of real individually colored slate faces.
 a=.044;rise=.113
 pts=[(x-a,h+.025,z-a),(x+a,h+.025,z-a),(x+a,h+.025,z+a),(x-a,h+.025,z+a)]
 top=(x,h+.025+rise,z)
 for i in range(4):
  j=(i+1)%4;face('slate-dark' if i%2 else 'slate',[pts[i],pts[j],top])
  # Place snow above the actual sloping pyramid, in three soft scallops.
  a=Vector(pts[i]);b=Vector(pts[j]);peak=Vector(top);n=(b-a).cross(peak-a).normalized()
  if n.y<0:n=-n
  def snowPt(u,t):return peak.lerp(a.lerp(b,u),t)+n*.0038
  for k in range(8):
   u=k/8;v=(k+1)/8;aa=.47+.13*math.sin(k*1.8+i);bb=.47+.13*math.sin((k+1)*1.8+i)
   face('snow',[snowPt(u,.02),snowPt(u,aa),snowPt(v,bb),snowPt(v,.02)])
 rod('metal',top,(x,top[1]+.023,z),.0018,6)
for sx in [-1,1]:
 for sz in [-1,1]:belfry(sx*.177,sz*.120,.327 if sz<0 else .294)
for z in [-.117,-.035,.047]:
 for s in [-1,1]:
  pier(s*.117,z,.032,.245,.021)
  window(s*.114,.135,z,.029,.080,s*math.pi/2,False)
  # Small dark stone buttresses capped with snow.
  block('stone-trim',s*.221,.019,z,.032,.083,.038,.003)
  block('snow',s*.221,.102,z,.034,.006,.041,.002)
for x in [-.07,.07]:window(x,.063,back,.036,.119,math.pi,False)
# Braziers near the front arch are warm amber glass volumes; no particle
# emitter or additional lore, only the illuminated stone bowls of the art.
for s in [-1,1]:
 x=s*.095;z=.191;block('stone-shadow',x,.012,z,.041,.012,.041,.003);block('stone',x,.024,z,.031,.040,.031,.003);cyl('metal',x,.064,z,.016,.007,.023,10);cyl('glass-amber',x,.071,z,.015,.006,.012,10)
for j in range(4):block('stone-trim',0,j*.006,.202-j*.010,.137,.006,.018,.002)
# Irregular small snow caps along the ground ledge, not white blocks.
for s in [-1,1]:
 for k in range(12):
  x=s*(.13+r.random()*.095);z=-.152+r.random()*.28
  block('snow',x,.031+r.random()*.002,z,.018+r.random()*.020,.004,.018+r.random()*.018,.004)
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055),'snow':(.71,.79,.85)}
textures=pathlib.Path(os.environ.get('WEND_KARVE_TEXTURES',str(P/'textures')))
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
 mesh=bpy.data.meshes.new('Karve Winter Hall · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('karve-winter-hall-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'karve-winter-hall.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Karve-Winter-Hall.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1100;s.render.resolution_y=850;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.10,.12,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.23))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.23))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=1.05;s.camera=c;s.render.filepath=str(P/'karve-winter-hall-review.png');bpy.ops.render.render(write_still=True)
