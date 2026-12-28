"""Original WEND Seismit merchant hall based on the existing atlas depiction. Blender 4.x."""
import bpy, math, pathlib, os, random
from mathutils import Vector
from collections import defaultdict
P=pathlib.Path(os.environ.get('WEND_SEISMIT_OUT','wend-seismit-output'));P.mkdir(parents=True,exist_ok=True)
r=random.Random(81231)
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
 face('stone-trim',pts);bottom=[orient(cx,y,cz,ang,u,-.018,d) for u,d in [(-w*.65,0),(w*.65,0),(w*.65,.021),(-w*.65,.021)]];face('stone-shadow',list(reversed(bottom)));
 for i in range(4):j=(i+1)%4;face('stone-trim',[pts[i],pts[j],bottom[j],bottom[i]])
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

# Three monumental through-open Gothic arches face the market square.
# A compact LOD-friendly native Blender mesh, built from the atlas's own painting.
W=.482;D=.31;front=.147;back=-.147;floor=.015;spring=.207;top=.248
block('stone-shadow',0,0,0,W+.022,.011,D+.021,.009)
block('stone-trim',0,.011,0,W+.010,.009,D+.012,.006)
for j in range(7):
 for i in range(11):
  block('stone-trim' if (j+i*3)%7==0 else 'stone',-.221+i*.044,.020,-.13+j*.043,.040,.006,.039,.0018)
# Three real openings on front and rear; arched masonry extruded across wall depth.
def open_bay(x,z,ang,w=.112,h=.185):
 inner=arch(w,h,12);depth=.030
 for j in range(len(inner)-1):
  u,v=inner[j];a,b=inner[j+1]
  if abs(u-a)<.000001:continue
  face('stone',[orient(x,floor,z,ang,u,v,0),orient(x,floor,z,ang,a,b,0),orient(x,floor,z,ang,a,top-floor,0),orient(x,floor,z,ang,u,top-floor,0)])
  face('stone-shadow',[orient(x,floor,z,ang,u,top-floor,-depth),orient(x,floor,z,ang,a,top-floor,-depth),orient(x,floor,z,ang,a,b,-depth),orient(x,floor,z,ang,u,v,-depth)])
  face('stone-shadow',[orient(x,floor,z,ang,u,v,-depth),orient(x,floor,z,ang,a,b,-depth),orient(x,floor,z,ang,a,b,0),orient(x,floor,z,ang,u,v,0)])
 for n in range(2):archivolt(x,floor,z,w+n*.014,h+n*.007,ang,.005,'stone-trim' if n==0 else 'stone-shadow',.005-n*.002)
 # Individually shaped voussoirs accentuate the ribs.
 ar=arch(w+.012,h+.006,12);outer=arch(w+.022,h+.012,12)
 for j in range(2,len(ar)-2):
  a,b=ar[j],ar[j+1];c,d=outer[j],outer[j+1]
  face('stone-trim' if j%3!=0 else 'stone',[orient(x,floor,z,ang,*a,.007),orient(x,floor,z,ang,*b,.007),orient(x,floor,z,ang,*d,.007),orient(x,floor,z,ang,*c,.007)])
for z,ang in [(front,0),(back,math.pi)]:
 for x in [-.153,0,.153]:open_bay(x,z,ang)
 for x in [-.230,-.077,.077,.230]:
  block('stone',x,.025,z-(.012 if z>0 else -.012),.041,.221,.034,.004)
  pier(x,z,.024,.209,.025)
  cyl('stone-shadow',x,.025,z,.024,.012,.020,8);cyl('stone-trim',x,.037,z,.020,.007,.015,8)
  cyl('stone',x,.044,z,.011,.154,.011,10);cyl('stone-trim',x,.198,z,.015,.012,.021,8)
 # horizontal stringcourse above pointed arches
 block('stone-shadow',0,.244,z,.487,.012,.040,.003);block('stone-trim',0,.256,z,.495,.012,.047,.003)
# Side two-bay arcade, open sightlines through all facades.
for x,ang in [(-.225,-math.pi/2),(.225,math.pi/2)]:
 for z in [-.073,.073]:open_bay(x,z,ang,.101,.172)
 for z in [-.144,0,.144]:
  block('stone',x,.025,z,.032,.224,.038,.003);pier(x,z,.024,.210,.025)
# High-level interior stone floor and upper storey, dark timber and windows.
block('wood',0,.244,0,W*.93,.019,D*.88,.002)
block('stone',0,.266,0,W,.089,D,.004)
for z,ang in [(front+.009,0),(back-.009,math.pi)]:
 for x in [-.184,-.123,-.061,0,.061,.123,.184]:
  window(x,.278,z,.026,.058,ang,False)
 for x in [-.215,-.153,-.09,-.03,.03,.09,.153,.215]:
  rod('stone-trim',orient(x,.267,z,ang,0,0,.005),orient(x,.267,z,ang,0,.082,.005),.0028,6)
for x,ang in [(-.241,-math.pi/2),(.241,math.pi/2)]:
 for z in [-.086,0,.086]:window(x,.275,z,.028,.060,ang,False)
block('stone-shadow',0,.349,0,.493,.013,.324,.004);block('stone-trim',0,.360,0,.505,.011,.333,.003)
# Main steep slate roof ridge follows the long market facade.
gable_roof(0,0,.372,.34,.516,.126,math.pi/2,True)
# Three small projecting gabled dormers, each with a genuine miniature window.
for i,x in enumerate([-.153,0,.153]):
 z=.092;gw=.104;gd=.102;gh=.035+.009*(i==1)
 block('stone',x,.378,z,gw,gh,gd,.005)
 gable_roof(x,z,.378+gh,gw+.010,gd+.012,.062,0,True)
 window(x,.381,z+gd*.52,.030,.043,0,False)
 for sx in [-1,1]:
  rod('stone-trim',(x+sx*.048,.383,z+.055),(x,.378+gh+.055,z+.055),.003,6)
 # Dark metal finials accent the skyline without new heraldry.
 rod('metal',(x,.378+gh+.062,z+.054),(x,.378+gh+.080,z+.054),.002,6)
# Artwork's coloured guild textiles: actual curved pennants with gold edging,
# symbolic ship, hammers, grain, not newly invented country crests.
for i,x in enumerate([-.153,0,.153]):
 y=.163;z=front+.013;w=.064;h=.083
 rod('metal',(x-w*.57,y,z),(x+w*.57,y,z),.0025,8)
 cloth=['cloth-red','cloth-green','cloth-blue'][i]
 def banner(u,v,d=0):
  return (x+u*w,y-v*h,z+.003*math.sin(u*math.pi*3)*math.sin(v*math.pi*.84)+d)
 for a in range(12):
  u=-.5+a/12;v=u+1/12
  bot=lambda t:.82+.18*(1-abs(2*t))
  for j in range(8):
   t0=j/8;t1=(j+1)/8
   face(cloth,[banner(u,t0*bot(u)),banner(v,t0*bot(v)),banner(v,t1*bot(v)),banner(u,t1*bot(u))])
  face('cloth-gold',[banner(u,bot(u)-.055,.0007),banner(v,bot(v)-.055,.0007),banner(v,bot(v),.0007),banner(u,bot(u),.0007)])
 for s in [-1,1]:
  face('cloth-gold',[banner(s*.49,.03,.001),banner(s*.45,.03,.001),banner(s*.45,.84,.001),banner(s*.49,.81,.001)])
 def sym(points):face('cloth-gold',[banner(u,v,.004) for u,v in points])
 if i==0: # ship
  sym([(-.35,.60),(.35,.60),(.20,.70),(-.19,.70)])
  sym([(-.04,.20),(.25,.55),(-.04,.55)]);sym([(-.09,.27),(-.30,.55),(-.09,.55)])
  rod('cloth-gold',banner(-.04,.15,.004),banner(-.04,.63,.004),.0011,6)
 elif i==1: # crossed hammers
  for s in [-1,1]:
   rod('cloth-gold',banner(s*.27,.29,.004),banner(-s*.23,.67,.004),.0022,6)
   sym([(s*.10,.25),(s*.31,.17),(s*.41,.29),(s*.19,.37)])
 else: # wheat sprig
  rod('cloth-gold',banner(0,.19,.004),banner(0,.72,.004),.0011,5)
  for n in range(4):
   for s in [-1,1]:
    yy=.27+n*.10;sym([(0,yy+.07),(s*.19,yy),(s*.21,yy+.09),(0,yy+.13)])
# Recessed warm lanterns, wooden stall tables, crates, barrels and grain.
for i,x in enumerate([-.156,0,.156]):
 rod('metal',(x,.233,.075),(x,.183,.075),.0015,6)
 cyl('metal',x,.159,.075,.012,.005,.009,8);cyl('glass-amber',x,.164,.075,.009,.017,.009,8);cyl('metal',x,.181,.075,.012,.004,.005,8)
 for z in [-.075,.015]:
  block('wood',x,.062,z,.101,.013,.051,.001)
  for a in [-1,1]:
   for b in [-1,1]:
    block('wood',x+a*.040,.027,z+b*.019,.008,.035,.008,.001)
  for j in range(3):
   xx=x+(j-1)*.029
   block('goods' if j%2 else 'goods-ochre',xx,.075,z,.022,.011,.026,.005)
 for j in range(2):
  xx=x-.044+j*.085;zz=-.115
  cyl('wood',xx,.027,zz,.012,.009,.015,10);cyl('wood',xx,.036,zz,.015,.016,.013,10)
  cyl('metal',xx,.031,zz,.014,.003,.014,10);cyl('metal',xx,.046,zz,.014,.003,.014,10)
# Narrow front steps and layered cornices.
for j in range(3):block('stone-trim' if j==2 else 'stone-shadow',0,.001+j*.006,.179-j*.010,.472,.006,.021,.002)
# The original illustration has climbing ivy, carved planters and foliage.
# A few hundred actual shaped, folded ivy leaves preserve the silhouette.
def leaf(center,sx,sy,angle,mat):
 x,y,z=center
 def p(u,v,q=0):
  return (x+u*math.cos(angle)-v*math.sin(angle),y+u*math.sin(angle)+v*math.cos(angle),z+q)
 mid=p(0,0,.003)
 outline=[p(0,-sy),p(-sx,-sy*.25),p(-sx*.82,sy*.45),p(0,sy),p(sx*.82,sy*.45),p(sx,-sy*.25)]
 for i in range(6):face(mat,[outline[i],outline[(i+1)%6],mid])
for side in [-1,1]:
 x=side*.225;z=.165
 for i in range(6):
  xx=x+side*.006*math.sin(i*1.7);y0=.035+i*.04;y1=y0+.040
  rod('wood',(xx,y0,z),(xx+side*.005,y1,z+.002),.0012,5)
 for i in range(90):
  y=.044+r.random()*.244
  xx=x+r.uniform(-.022,.023)+.008*math.sin(y*55)
  leaf((xx,y,z+r.uniform(.004,.013)),r.uniform(.004,.009),r.uniform(.006,.012),r.uniform(-1.8,1.8),r.choice(['ivy-leaf','ivy-light','ivy-shadow']))
 for i in range(2):
  xx=x-side*(.014+i*.028);zz=.194
  cyl('stone-shadow',xx,.014,zz,.014,.007,.013,10)
  cyl('stone-trim',xx,.020,zz,.012,.020,.016,10)
  cyl('stone-trim',xx,.039,zz,.017,.004,.017,12)
  for j in range(15):
   theta=r.random()*math.tau;rr=r.random()*.016
   leaf((xx+math.cos(theta)*rr,.044+r.random()*.01,zz+math.sin(theta)*rr),.005,.007,r.random()*math.tau,r.choice(['ivy-leaf','ivy-light','flower']))
# ------- Material construction, triangulation, export -------
colors={'stone':(.32,.36,.37),'stone-trim':(.51,.52,.47),'stone-shadow':(.20,.23,.25),'slate':(.105,.15,.19),'slate-light':(.16,.205,.23),'slate-dark':(.065,.09,.13),'metal':(.32,.24,.12),'recess':(.018,.024,.026),'glass-amber':(.18,.080,.022),'glass-blue':(.024,.076,.104),'wood':(.16,.095,.055),'cloth-red':(.30,.048,.036),'cloth-green':(.045,.16,.11),'cloth-blue':(.04,.10,.21),'cloth-gold':(.70,.40,.10),'cloth-purple':(.19,.085,.21),'goods':(.42,.27,.12),'goods-ochre':(.59,.39,.16),'ivy-leaf':(.11,.20,.075),'ivy-light':(.26,.32,.075),'ivy-shadow':(.065,.11,.04),'flower':(.78,.72,.51)}
textures=pathlib.Path(os.environ.get('WEND_SEISMIT_TEXTURES',str(P/'textures')))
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
 mesh=bpy.data.meshes.new('Seismit merchant hall · '+name);mesh.from_pydata(verts,[],faces);mesh.update()
 obj=bpy.data.objects.new('seismit-merchant-hall-'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(material(name))
 layer=mesh.uv_layers.new(name='UVMap');offset=0
 for poly in mesh.polygons:
  for li in poly.loop_indices:layer.data[li].uv=uvs[offset];offset+=1
 # Recalculate outward surface normals for the assembled individual pieces.
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
 mesh.calc_loop_triangles();total+=len(mesh.loop_triangles);print(name,len(mesh.loop_triangles),flush=True)
print('TOTAL TRIANGLES',total,flush=True)
for o in bpy.context.scene.objects:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(P/'seismit-merchant-hall.glb'),export_format='GLB',use_selection=True,export_yup=True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'WEND-Seismit-Merchant-Hall.blend'))
# Actual model renders, no generated concept art or reconstruction of screenshots.
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=16
s.render.resolution_x=1100;s.render.resolution_y=850;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Storm sky');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.085,.10,.12,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.48
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.001));m=bpy.data.materials.new('Charcoal display plinth');m.diffuse_color=(.075,.10,.12,1);bpy.context.object.data.materials.append(m)
def light(loc,power,size,color):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;o.rotation_euler=(Vector((0,0,.21))-o.location).to_track_quat('-Z','Y').to_euler()
light((1.7,-2.3,2.6),160,1.5,(1,.84,.63));light((-1.8,1.4,1.8),110,1.1,(.63,.79,1));light((-.8,-.7,2.5),26,2.1,(.78,.87,1))
bpy.ops.object.camera_add(location=(1.18,-1.9,1.23));c=bpy.context.object;c.rotation_euler=(Vector((0,0,.21))-c.location).to_track_quat('-Z','Y').to_euler();c.data.type='ORTHO';c.data.ortho_scale=.98;s.camera=c;s.render.filepath=str(P/'seismit-merchant-hall-review.png');bpy.ops.render.render(write_still=True)
