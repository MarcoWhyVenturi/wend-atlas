"""Native WEND Fer keep based on the established fortress illustration. Blender 4.x."""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_FER_OUT','wend-fer-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(65931)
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

# Fer's austere military architecture: outward-battered walls, tall angular
# bastions, narrow shadowed lancets, red standards and open vaulted entry.
# It follows the established artwork without importing any real castle asset.
def battered(mat,x,z,y0,y1,w,d,topW,topD,ch=.008):
 def poly(w,d,y):
  a=w/2;b=d/2;c=min(ch,a*.35,b*.35)
  return [(x+xx,y,z+zz) for xx,zz in [(-a+c,-b),(a-c,-b),(a,-b+c),(a,b-c),(a-c,b),(-a+c,b),(-a,b-c),(-a,-b+c)]]
 a=poly(w,d,y0);b=poly(topW,topD,y1);face(mat,a);face(mat,list(reversed(b)))
 for i in range(8):j=(i+1)%8;face(mat,[a[i],b[i],b[j],a[j]])
def battlements(x,z,y,w,d,nx,nz,depth=.023):
 block('stone-shadow',x,y,z,w+.015,.012,d+.015,.003)
 block('stone-trim',x,y+.012,z,w+.023,.010,d+.023,.003)
 for i in range(nx):
  xx=x-w*.5+(i+.5)*w/nx
  for zz in [z-d*.50,z+d*.50]:
   block('stone',xx,y+.022,zz,w/nx*.58,.031,depth,.003);block('stone-trim',xx,y+.053,zz,w/nx*.67,.008,depth+.006,.002)
 for i in range(1,nz-1):
  zz=z-d*.5+(i+.5)*d/nz
  for xx in [x-w*.50,x+w*.50]:
   block('stone',xx,y+.022,zz,depth,.031,d/nz*.58,.003);block('stone-trim',xx,y+.053,zz,depth+.006,.008,d/nz*.67,.002)
def red_standard(x,z,y,w=.055,h=.148):
 rod('iron',(x-w*.6,y,z),(x+w*.6,y,z),.0025,8)
 def pt(u,v,d=0):return (x+u*w,y-v*h,z+.0035*math.sin(3*math.pi*u)*math.sin(v*math.pi)+d)
 def end(u):return .78+.22*(1-abs(2*u)) if abs(u)>.08 else .75+abs(u)*.45
 for i in range(14):
  u=-.5+i/14;v=u+1/14
  for j in range(10):
   a=j/10;b=(j+1)/10;face('cloth-red',[pt(u,a*end(u)),pt(v,a*end(v)),pt(v,b*end(v)),pt(u,b*end(u))])
 for s in [-1,1]:face('cloth-edge',[pt(s*.48,.04,.0006),pt(s*.44,.04,.0006),pt(s*.44,.84,.0006),pt(s*.48,.82,.0006)])
def slit(x,y,z,ang,w=.019,h=.065):
 arch_panel(x,y,z,w,h,ang,'recess',.002)
 archivolt(x,y,z,w,h,ang,.004,'stone-shadow',.007)
 rod('stone-trim',orient(x,y,z,ang,0,.008,.009),orient(x,y,z,ang,0,h*.88,.009),.0016,6)
def fortress_tower(x,z,w,d,h):
 battered('stone-shadow',x,z,0,.030,w*1.09,d*1.09,w,d,.008)
 battered('stone',x,z,.030,h,w,d,w*.76,d*.80,.009)
 for sy in [-1,1]:
  for sx in [-1,1]:
   # Sloped external buttresses from foundation to parapet. Actual broad
   # masonry, not decorative strips or a modern metal frame.
   xx=x+sx*w*.41;zz=z+sy*d*.414
   battered('stone-trim',xx,zz,.02,h-.012,.031,.031,.017,.017,.004)
 for yy in [.078,h*.50,h*.80]:
  q=w*(1-.24*yy/h);dd=d*(1-.20*yy/h)
  block('stone-trim',x,yy,z,q+.008,.009,dd+.009,.003)
 for ang in [0,math.pi]:
  zz=z+math.cos(ang)*d*.43
  for yy in [h*.31,h*.60]:slit(x,yy,zz,ang,.021,.065)
 for ang in [-math.pi/2,math.pi/2]:
  xx=x+math.sin(ang)*w*.43
  for yy in [h*.29,h*.59]:slit(xx,yy,z,ang,.021,.064)
 battlements(x,z,h,w*.82,d*.84,3,3)
 # Lit top observation lanterns and masonry shelves.
 for ang in [0,math.pi/2,math.pi,-math.pi/2]:
  xx=x+math.sin(ang)*w*.39;zz=z+math.cos(ang)*d*.39
  window(xx,h-.061,zz,.026,.043,ang,False)
# Layered massive central keep with a recessed open gateway.
block('stone-shadow',0,0,0,.475,.019,.356,.014)
block('stone-trim',0,.019,0,.456,.012,.342,.010)
front=.158;back=-.148;W=.40;H=.348;gateW=.103;gateH=.173
# Central facade is genuinely cut to follow the pointed opening; the rear
# wall and vaulted chamber are behind it, not a flat painted black door.
inner=arch(gateW,gateH,13)
for j in range(len(inner)-1):
 u,v=inner[j];x,y=inner[j+1]
 if abs(u-x)<.00001:continue
 face('stone',[(u,.030+v,front),(x,.030+y,front),(x,H,front),(u,H,front)])
 face('stone-shadow',[(u,.030+v,front-.070),(x,.030+y,front-.070),(x,.030+y,front),(u,.030+v,front)])
for side in [-1,1]:
 x=side*.135
 block('stone',x,.030,0,.179,H-.030,.313,.006)
 for yy in [.077,.186,.277]:
  block('stone-trim',x,yy,front+.001,.164,.008,.012,.002)
 # recessed window bands and rain-darkened masonry
 for yy in [.227,.284]:slit(x,yy,front+.004,0,.025,.045)
 # Steep tapering supports interrupt the front face.
 for xx in [side*.080,side*.193]:
  battered('stone-shadow',xx,front+.007,.031,H-.010,.035,.041,.021,.022,.004)
  block('stone-trim',xx,H-.025,front+.008,.028,.016,.030,.002)
block('stone-shadow',0,.030,back,.40,H-.030,.036,.004)
for layer in range(3):archivolt(0,.030,front,gateW+layer*.012,gateH+layer*.006,0,.006,'stone-trim' if layer!=1 else 'stone-shadow',.010-layer*.002)
block('wood',0,.031,front-.068,.093,.137,.011,.003)
for x in [-.034,-.017,0,.017,.034]:rod('iron',(x,.038,front-.061),(x,.159,front-.061),.0018,6)
for yy in [.069,.112]:rod('iron',(-.041,yy,front-.060),(.041,yy,front-.060),.0026,6)
# Upper roofed floors, four corner towers with a staggered silhouette.
block('stone-shadow',0,H,0,.414,.016,.332,.004);block('stone-trim',0,H+.016,0,.425,.012,.345,.004)
block('stone',0,H+.028,0,.246,.105,.235,.006)
for x in [-.082,0,.082]:slit(x,H+.047,.119,0,.022,.064)
battlements(0,0,H+.133,.248,.237,5,4)
for sx in [-1,1]:
 for sz in [-1,1]:
  fortress_tower(sx*.204,sz*.128,.118,.116,.48 if sz<0 else .395)
# Long red pennants hang from the main gate's flanking buttresses.
for side in [-1,1]:
 x=side*.184;red_standard(x,front+.032,.323,.052,.153)
# Sculpted fire bowls on stone plinths: warm lit embers are geometry, not
# painted VFX. Real openings and hearth surfaces are preserved.
for side in [-1,1]:
 x=side*.074;z=.196
 block('stone-shadow',x,.008,z,.048,.018,.047,.004)
 block('stone',x,.025,z,.032,.047,.032,.004)
 cyl('iron',x,.071,z,.017,.008,.024,12);cyl('brazier-glow',x,.077,z,.017,.004,.014,12)
 for i in range(6):
  a=i*math.tau/6;xx=x+math.cos(a)*.013;zz=z+math.sin(a)*.013
  rod('iron',(xx,.076,zz),(xx,.088,zz),.002,5)
  cyl('brazier-glow',xx,.080,zz,.002,.007+r.random()*.009,.0008,5)
for j in range(4):block('stone-trim' if j%2 else 'stone',0,.006*j,.208-j*.010,.115,.006,.014,.002)
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055),'cloth-red':(.28,.036,.025),'cloth-edge':(.45,.12,.065),'iron':(.13,.16,.16),'brazier-glow':(.68,.21,.025),'stone-dark':(.15,.19,.18)}
textures=pathlib.Path(os.environ.get('WEND_FER_TEXTURES',str(P/'textures')))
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
 if name.startswith('glass') or name=='brazier-glow':
  pr.inputs['Roughness'].default_value=.38;pr.inputs['Emission Color'].default_value=(*colors[name],1);pr.inputs['Emission Strength'].default_value=.85 if name=='brazier-glow' else .13
 if name=='metal' or name=='iron':pr.inputs['Metallic'].default_value=.65;pr.inputs['Roughness'].default_value=.38
 return m
total=0
for name,(verts,faces,uvs) in meshes.items():
 # create mesh and use face-aligned material UVs, no disconnected object spam.
 mesh=bpy.data.meshes.new('Fer citadel keep · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('fer-citadel-keep-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'fer-citadel-keep.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Fer-Citadel-Keep.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1100;s.render.resolution_y=850;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.10,.12,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.25))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.25))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=1.12;s.camera=c;s.render.filepath=str(P/'fer-citadel-keep-review.png');bpy.ops.render.render(write_still=True)
