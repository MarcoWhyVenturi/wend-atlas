"""An original miniature Gothic cathedral for Vigerval; shape follows WEND's own
established city skyline, not any third-party model. Build with Blender 4.x.
Coordinates are in atlas world units, x=horizontal, y=height, z=depth.
"""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_CATHEDRAL_OUT','wend-cathedral-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(49131)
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
# ------- Nave, terrace and church cross plan -------
for i in range(3):block('stone-shadow' if i==0 else 'stone-trim',0,i*.014,0,.392-i*.025,.014,.690-i*.024,.009)
block('stone',0,.042,0,.29,.294,.612,.011)
block('stone-shadow',0,.055,0,.315,.011,.623,.006);block('stone-trim',0,.326,0,.324,.015,.634,.005)
gable_roof(0,0,.341,.323,.655,.172)
# Cross arms and side aisles.
block('stone',0,.043,-.085,.503,.249,.205,.008)
gable_roof(0,-.085,.292,.232,.523,.132,math.pi/2)
# Tall pilasters and restrained stone courses reinforce the nave and crossing.
for side in [-1,1]:
 for zz in [-.266,-.172,-.028,.117,.252]:
  pier(side*.151,zz,.052,.275,.019)
for side in [-1,1]:
 block('stone-shadow',side*.178,.043,0,.106,.038,.59,.008);block('stone',side*.178,.081,0,.098,.127,.58,.006)
 gable_roof(side*.178,0,.208,.114,.607,.055)
 for j,z in enumerate([-.233,-.087,.06,.207]):
  window(side*.147,.149,z,.045,.155,side*math.pi/2,True)
  window(side*.229,.09,z,.042,.092,side*math.pi/2,j%2==0)
  pier(side*.233,z-.035,.043,.204,.037)
  flying(.233,z-.035,side,.245,.324)
  pinnacle(side*.233,z-.035,.247,.083,.017)
 window(side*.252,.126,-.085,.071,.139,side*math.pi/2,True)
 rose(side*.254,.29,-.085,.039,side*math.pi/2)
# Apse and faceted buttresses.
cyl('stone-shadow',0,.046,-.303,.144,.034,.144,12);cyl('stone',0,.080,-.303,.138,.231,.138,12);cyl('slate',0,.311,-.303,.15,.143,.003,12)
for k in range(5):
 t=(k+4)*math.pi/6;xx=math.sin(t)*.137;zz=-.303+math.cos(t)*.137;window(xx,.116,zz,.045,.151,t,True)
# Front portal, gable, rosace, three pinnacles.
portal(0,.049,.31,.112,.202,0);rose(0,.285,.315,.049,0)
for s in [-1,1]:
 pier(s*.093,.309,.045,.248,.032);pinnacle(s*.093,.309,.302,.079,.014)
window(0,.352,.330,.037,.110,0,True)
for side in [-1,1]:
 window(side*.054,.348,.330,.028,.047,0,True)
 rod('stone-trim',(side*.080,.350,.335),(side*.018,.466,.335),.0032,6)
pinnacle(0,.313,.480,.089,.020)
# Twin towers: buttressed stone blocks, pointed openings, spires with ridged seams.
for side in [-1,1]:
 x=side*.205;z=.183
 block('stone-shadow',x,.038,z,.176,.037,.176,.010)
 block('stone',x,.074,z,.145,.392,.145,.009)
 for y in [.075,.21,.34,.466]:
  block('stone-trim',x,y,z,.162,.015,.162,.006)
 for sx in [-1,1]:
  for sz in [-1,1]:
   pier(x+sx*.065,z+sz*.065,.072,.402,.025)
   pinnacle(x+sx*.066,z+sz*.066,.474,.099,.015)
 for a in [0,math.pi/2,math.pi,3*math.pi/2]:
  cx=x+math.sin(a)*.074;cz=z+math.cos(a)*.074
  window(cx,.126,cz,.036,.095,a,True)
  window(cx,.262,cz,.042,.105,a,False)
  window(cx,.378,cz,.053,.075,a,True)
 cyl('stone-shadow',x,.481,z,.094,.020,.078,8)
 cyl('slate',x,.501,z,.081,.033,.070,8)
 cyl('slate-dark',x,.534,z,.070,.096,.038,8)
 cyl('slate',x,.630,z,.038,.117,.0015,8)
 for k in range(8):
  t=k*math.tau/8;rod('metal',(x+math.cos(t)*.071,.533,z+math.sin(t)*.071),(x+math.cos(t)*.003,.744,z+math.sin(t)*.003),.0018,6)
 rod('metal',(x,.746,z),(x,.779,z),.0023,6);cyl('metal',x,.776,z,.007,.014,.001,8)
# Central crossing lantern and narrow flèche, a distinctive skyline.
cyl('stone-shadow',0,.376,-.085,.096,.020,.091,8);cyl('stone',0,.396,-.085,.087,.102,.087,8)
for k in range(8):
 a=k*math.tau/8;window(math.sin(a)*.086,.408,-.085+math.cos(a)*.086,.025,.073,a,k%2==0)
cyl('stone-trim',0,.499,-.085,.101,.016,.095,8);cyl('slate-dark',0,.515,-.085,.092,.038,.067,8);cyl('slate',0,.553,-.085,.067,.160,.032,8);cyl('slate-dark',0,.713,-.085,.032,.102,.002,8);rod('metal',(0,.815,-.085),(0,.846,-.085),.0021,6);cyl('metal',0,.843,-.085,.007,.014,.001,8)
# A few steps, raised stone lintels, iron fixtures and architectural masonry seams.
for i in range(5):block('stone-trim' if i%2==0 else 'stone',0,.009+i*.005,.343-i*.013,.19,.009+i*.005,.021,.002)
for side in [-1,1]:
 for x in [side*.11,side*.252]:
  rod('metal',(x,.066,.315),(x,.123,.315),.0035,6);block('glass-amber',x,.115,.324,.012,.018,.010,.002)
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055)}
textures=pathlib.Path(os.environ.get('WEND_CATHEDRAL_TEXTURES',str(P/'textures')))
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
 mesh=bpy.data.meshes.new('Vigerval cathedral · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('vigerval-cathedral-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'vigerval-cathedral.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Vigerval-Cathedral.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=32;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1200;s.render.resolution_y=1200;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.075,.095,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.34))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.38))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=1.20;s.camera=c;s.render.filepath=str(P/'vigerval-cathedral-review.png');bpy.ops.render.render(write_still=True)
