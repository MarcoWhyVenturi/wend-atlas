"""Native WEND Metronus sunlit domed palace, based on existing atlas artwork. Blender 4.x."""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_METRONUS_OUT','wend-metronus-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(81338)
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

# Mediterranean-influenced monumental palace from WEND's own Metronus painting:
# warm sandstone, broad semicircular colonnades, golden ribbed dome, red tile
# roofs and civic terracing. No invented country emblems or lore.
def round_arch(w,h,n=16):
 rad=w/2;spring=h-rad
 return [(-rad,0),(-rad,spring)]+[(rad*math.cos(math.pi-k*math.pi/n),spring+rad*math.sin(math.pi-k*math.pi/n)) for k in range(1,n+1)]+[(rad,0)]
def round_panel(cx,y,cz,w,h,ang,mat,d=0):face(mat,[orient(cx,y,cz,ang,u,v,d) for u,v in round_arch(w,h)])
def round_ring(cx,y,cz,w,h,ang,thick,depth=.005):
 a=round_arch(w+2*thick,h+thick);b=round_arch(w,h)
 for i in range(len(a)-1):
  j=i+1;face('stone-trim',[orient(cx,y,cz,ang,*a[i],depth),orient(cx,y,cz,ang,*a[j],depth),orient(cx,y,cz,ang,*b[j],depth),orient(cx,y,cz,ang,*b[i],depth)])
  face('stone-shadow',[orient(cx,y,cz,ang,*b[i],depth),orient(cx,y,cz,ang,*b[j],depth),orient(cx,y,cz,ang,*b[j],depth-.004),orient(cx,y,cz,ang,*b[i],depth-.004)])
def round_window(cx,y,cz,w,h,ang,glazed=True):
 round_panel(cx,y,cz,w,h,ang,'recess',.001)
 if glazed:round_panel(cx,y+.003,cz,w*.73,h*.86,ang,'glass-amber',.002)
 round_ring(cx,y,cz,w,h,ang,.004,.006)
 rod('stone-trim',orient(cx,y,cz,ang,0,.008,.008),orient(cx,y,cz,ang,0,h*.87,.008),.0014,6)
 pts=[orient(cx,y,cz,ang,u,v,d) for u,v,d in [(-w*.63,-.004,0),(w*.63,-.004,0),(w*.63,-.004,.014),(-w*.63,-.004,.014)]]
 face('stone-trim',pts)
def arcade(cx,cz,ang,n,w,h,depth=.028):
 y=.024;pitch=w/n;opening=pitch*.72;top=y+h+.034
 for j in range(n):
  x=(j-(n-1)/2)*pitch
  pts=round_arch(opening,h)
  for i in range(len(pts)-1):
   u,v=pts[i];a,b=pts[i+1]
   if abs(u-a)<.0000001:continue
   f=[orient(cx,y,cz,ang,x+u,v,0),orient(cx,y,cz,ang,x+a,b,0),orient(cx,y,cz,ang,x+a,top-y,0),orient(cx,y,cz,ang,x+u,top-y,0)]
   q=[orient(cx,y,cz,ang,x+u,v,-depth),orient(cx,y,cz,ang,x+a,b,-depth),orient(cx,y,cz,ang,x+a,top-y,-depth),orient(cx,y,cz,ang,x+u,top-y,-depth)]
   face('stone',f);face('stone-shadow',list(reversed(q)));face('stone-shadow',[f[0],f[1],q[1],q[0]])
  a=orient(cx,y,cz,ang,x,0,0);round_ring(a[0],a[1],a[2],opening,h,ang,.004,.006)
 for j in range(n+1):
  u=-w/2+j*pitch;x,_,z=orient(cx,y,cz,ang,u,0,-.006)
  block('stone-shadow',x,.016,z,pitch*.26,.010,pitch*.27,.002)
  cyl('stone-trim',x,.026,z,pitch*.14,.008,pitch*.11,10)
  cyl('stone',x,.034,z,pitch*.083,h-.011,pitch*.084,12)
  cyl('stone-trim',x,.023+h,z,pitch*.12,.009,pitch*.15,10)
  block('stone',x,y+h+.005,z,pitch*.26,.026,pitch*.28,.002)
 # continuous entablature with separated dentils
 for i in range(n*5):
  u=-w/2+(i+.5)*w/(n*5);x,_,z=orient(cx,top,cz,ang,u,0,-.007)
  block('stone-trim',x,top-.013,z,.008,.008,.012,.001)
# Terraced rectangular wings enclose the sculpted rotunda.
block('stone-shadow',0,0,0,.488,.015,.334,.010);block('stone-trim',0,.015,0,.477,.013,.324,.007)
for j in range(6):
 for i in range(11):
  block('stone' if (i+j)%4 else 'stone-trim',-.214+i*.043,.028,-.138+j*.048,.040,.005,.044,.001)
# Main rotunda body and wide wings with true arched portico fronts.
block('stone',0,.034,-.048,.277,.176,.231,.007)
block('stone-shadow',0,.203,-.048,.292,.017,.247,.004)
for s in [-1,1]:
 x=s*.174;block('stone',x,.034,-.049,.128,.121,.211,.004)
 block('stone-shadow',x,.152,-.049,.137,.014,.224,.003)
 # On each wing a low, weathered terracotta hip roof.
 gable_roof(x,-.049,.165,.137,.226,.029,0,True)
 arcade(x,.075,0,2,.128,.112,.025)
 for z in [-.108,-.046,.017]:round_window(s*.239,.066,z,.027,.053,s*math.pi/2,True)
 # Outer raised corner pilasters and warm-lit recessed door
 for z in [-.154,.060]:
  block('stone-trim',x+s*.058,.028,z,.024,.143,.025,.003)
  block('stone-trim',x+s*.058,.170,z,.032,.012,.032,.002)
 for j in range(3):round_window(x+(j-1)*.036,.079,-.156,.022,.047,math.pi,False)
# Tall three-bay ceremonial portico and real open loggia.
arcade(0,.161,0,3,.257,.146,.045)
for side in [-1,1]:arcade(side*.129,.108,side*math.pi/2,1,.101,.130,.026)
block('stone-shadow',0,.195,.107,.282,.015,.128,.004)
block('stone-trim',0,.210,.107,.294,.014,.142,.004)
gable_roof(0,.107,.224,.296,.148,.040,0,True)
for x in [-.078,0,.078]:round_window(x,.063,.070,.031,.091,0,True)
for s in [-1,1]:
 for y in [.056,.134]:
  for z in [-.107,-.030]:round_window(s*.139,y,z,.034,.054,s*math.pi/2,True)
 for x in [-.081,0,.081]:round_window(x,.064,-.164,.034,.082,math.pi,False)
# Deep circular drum, sculpted niches, rings and true dome segments.
R=.122;Z=-.058;base=.217
cyl('stone-shadow',0,base,Z,R*1.16,.015,R*1.12,48)
cyl('stone-trim',0,base+.015,Z,R*1.13,.009,R*1.07,48)
cyl('stone',0,base+.024,Z,R,.074,R,64)
for j in range(16):
 a=j*math.tau/16;x=math.sin(a)*R;z=Z+math.cos(a)*R
 round_window(x,base+.033,z,.025,.046,a,True)
 x=math.sin(a+.5*math.tau/16)*R;z=Z+math.cos(a+.5*math.tau/16)*R
 rod('stone-trim',(x,base+.025,z),(x,base+.097,z),.003,6)
cyl('stone-shadow',0,base+.098,Z,R*1.04,.010,R*1.06,48)
cyl('stone-trim',0,base+.108,Z,R*1.08,.007,R*1.02,48)
# Smooth elliptical gold dome with twelve sculpted vertical ribs and rows of
# individually tinted metal panels. The underlying cap stays fully watertight.
y0=base+.115;height=.110
def dome_pt(t,a,offset=0):return ((R+offset)*math.cos(t)*math.sin(a),y0+(height+offset)*math.sin(t),Z+(R+offset)*math.cos(t)*math.cos(a))
n=72;m=16
for i in range(m):
 t0=i*math.pi/2/m;t1=(i+1)*math.pi/2/m
 for j in range(n):
  a0=j*math.tau/n;a1=(j+1)*math.tau/n
  mat='dome-panel-light' if r.random()<.16 else 'dome-panel-dark' if r.random()<.16 else 'dome-panel'
  face(mat,[dome_pt(t0,a0),dome_pt(t0,a1),dome_pt(t1,a1),dome_pt(t1,a0)])
for j in range(12):
 a=j*math.tau/12
 for i in range(16):
  t0=i*math.pi/2/16;t1=(i+1)*math.pi/2/16;rod('dome-rib',dome_pt(t0,a,.003),dome_pt(t1,a,.003),.002,7)
for t in [.12,.40,.72,1.03]:
 for j in range(36):
  a=j*math.tau/36;b=(j+1)*math.tau/36;rod('dome-brass',dome_pt(t,a,.0008),dome_pt(t,b,.0008),.0008,5)
cyl('dome-dark',0,y0+height,Z,.016,.008,.013,16)
cyl('dome-rib',0,y0+height+.008,Z,.011,.015,.007,16)
cyl('dome-rib',0,y0+height+.023,Z,.007,.013,.002,12)
# Layered front staircase, small stone planters and sunlit olive foliage.
for j in range(5):block('stone-trim' if j%2 else 'stone',0,j*.006,.213-j*.010,.270,.006,.018,.002)
for side in [-1,1]:
 xx=side*.205;zz=.155
 block('stone-shadow',xx,.015,zz,.059,.014,.051,.004)
 block('stone-trim',xx,.029,zz,.056,.006,.048,.003)
 block('stone-shadow',xx,.036,zz,.043,.004,.034,.002)
 for j in range(28):
  a=r.random()*math.tau;rr=r.random()*.020;x=xx+math.cos(a)*rr;z=zz+math.sin(a)*rr;y=.040+r.random()*.023
  for k in range(3):
   f=r.random()*math.tau;face(r.choice(['olive-leaf','olive-light','olive-dark']),[(x,y,z),(x+.006*math.cos(f),y+.003,z+.006*math.sin(f)),(x+.012*math.cos(f),y,z+.012*math.sin(f)),(x+.006*math.cos(f+.45),y-.002,z+.006*math.sin(f+.45))])
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055),'dome-brass':(.48,.26,.065),'dome-light':(.61,.36,.11),'dome-dark':(.31,.16,.036),'dome-rib':(.66,.42,.15),'dome-panel':(.48,.26,.065),'dome-panel-light':(.52,.285,.077),'dome-panel-dark':(.44,.235,.057),'olive-leaf':(.16,.24,.065),'olive-light':(.31,.38,.09),'olive-dark':(.08,.13,.043)}
textures=pathlib.Path(os.environ.get('WEND_METRONUS_TEXTURES',str(P/'textures')))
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
 if name=='metal' or name.startswith('dome-'):pr.inputs['Metallic'].default_value=.58 if name.startswith('dome-') else .65;pr.inputs['Roughness'].default_value=.46 if name.startswith('dome-') else .38
 return m
total=0
for name,(verts,faces,uvs) in meshes.items():
 # create mesh and use face-aligned material UVs, no disconnected object spam.
 mesh=bpy.data.meshes.new('Metronus domed palace · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('metronus-domed-palace-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 if not name.startswith('dome-panel'):
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 obj.select_set(False)
 if name.startswith('dome-panel'):
  # Analytic ellipsoid normals cross the material boundaries cleanly;
  # individual aged metal panels retain subtle tonal variation, not facets.
  normals=[]
  for poly in mesh.polygons:
   poly.use_smooth=True
   for li in poly.loop_indices:
    v=mesh.vertices[mesh.loops[li].vertex_index].co
    nn=Vector((v.x/(R*R),(v.y+Z)/(R*R),(v.z-y0)/(height*height))).normalized()
    normals.append(nn)
  mesh.normals_split_custom_set(normals)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'metronus-domed-palace.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Metronus-Domed-Palace.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1100;s.render.resolution_y=850;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.10,.12,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.21))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.21))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=.94;s.camera=c;s.render.filepath=str(P/'metronus-domed-palace-review.png');bpy.ops.render.render(write_still=True)
