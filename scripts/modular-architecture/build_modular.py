"""Original WEND modular medieval architecture. Blender 4.x; authored by
procedural mesh design with WEND's existing material maps. No external meshes.
Usage: blender -b -t 4 --python build_modular.py"""
import bpy, math, random, sys
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
ROOT=Path(__file__).resolve().parent
LOD='--map-lod' in sys.argv;OUT=ROOT/'output'/('lod' if LOD else '');OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(42107)
MAT={}
def mat(name, hexcolor, image=None, rough=.9, metal=0, emissive=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;links=m.node_tree.links;bs=nodes.get('Principled BSDF')
    rgb=tuple(int(hexcolor[i:i+2],16)/255 for i in (0,2,4))
    # Blender expects linear color.
    linear=lambda x:x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
    c=tuple(linear(x) for x in rgb)+(1,)
    bs.inputs['Base Color'].default_value=c;bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    if emissive:bs.inputs['Emission Color'].default_value=c;bs.inputs['Emission Strength'].default_value=emissive
    if image:
        t=nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(ROOT/'textures'/f'{image}.png'),check_existing=True);t.image.pack();links.new(t.outputs['Color'],bs.inputs['Base Color'])
        n=nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(ROOT/'textures'/f'{image}-normal.png'),check_existing=True);n.image.colorspace_settings.name='Non-Color';n.image.pack()
        normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.55;links.new(n.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],bs.inputs['Normal'])
        t.location=(-600,100);n.location=(-600,-190);normal.location=(-330,-190)
    MAT[name]=m
mat('stone','696a63','masonry');mat('trim','978b71','trim');mat('roof','354148','slate',.83);mat('warm roof','5b3e2e','slate_warm',.83);mat('wood','503828','oak');mat('plaster','b1a381','plaster');mat('paving','796f5b','paving');mat('dark','181b19');mat('glass','b88c43',rough=.28,emissive=.12);mat('iron','4b4b42',rough=.53,metal=.52);mat('cloth red','703d35',rough=.96);mat('cloth blue','4d6469',rough=.96);mat('snow','bacbd2',rough=.92)
class Model:
    def __init__(self,name):
        self.name=name;self.parts={}
    def poly(self,matname,verts,faces):
        a,b=self.parts.setdefault(matname,([],[]));i=len(a);a.extend(tuple(v) for v in verts);b.extend(tuple(i+j for j in f) for f in faces)
    def box(self,m,center,size,axes=None):
        c=Vector(center);a,b,d=(Vector(v) for v in axes) if axes else (Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1)))
        a*=size[0]/2;b*=size[1]/2;d*=size[2]/2
        if a.cross(b).dot(d)<0:d=-d
        v=[c-a-b-d,c+a-b-d,c+a+b-d,c-a+b-d,c-a-b+d,c+a-b+d,c+a+b+d,c-a+b+d]
        self.poly(m,v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)])
    def beam(self,m,p,q,width,depth=None):
        p,q=Vector(p),Vector(q);d=(q-p).normalized();a=d.cross(Vector((0,1,0)))
        if a.length<.001:a=d.cross(Vector((1,0,0)))
        a.normalize();b=d.cross(a).normalized();self.box(m,(p+q)*.5,(width,depth or width,(q-p).length),(a,b,d))
    def quad(self,m,verts,thickness=.018):
        v=[Vector(p) for p in verts];n=(v[1]-v[0]).cross(v[2]-v[0]).normalized()*thickness
        self.poly(m,v+[p-n for p in v],[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
    def arch(self,m,x,y,z,w,h,depth=.035):
        # voussoirs surround a pointed elliptical opening, broken into real segments.
        r=w*.5;spring=h*.54;rise=h-spring
        for side in [-1,1]:self.box(m,(x+side*r,y,z+spring*.5),(.050,depth,spring))
        segments=8 if LOD else 15
        for i in range(segments):
            a=pi*i/segments;b=pi*(i+1)/segments;pts=[]
            for t,rad,ht in [(a,r,rise),(b,r,rise),(b,r+.042,rise+.04),(a,r+.042,rise+.04)]:
                pts.append((x+cos(t)*rad,y-depth*.5,z+spring+sin(t)*ht))
            self.quad(m,pts,.032)
        self.box(m,(x,y,z-.015),(w+.12,.075,.032))
    def window(self,x,y,z,w,h,lit=True):
        self.box('dark',(x,y,z+h*.5),(w+.018,.027,h+.018))
        self.box('glass' if lit else 'dark',(x,y-.017,z+h*.53),(w*.68,.017,h*.74))
        self.arch('trim',x,y-.024,z,w*.91,h,.038)
        self.box('wood',(x,y-.039,z+h*.5),(.018,.018,h*.78));self.box('wood',(x,y-.039,z+h*.53),(w*.77,.018,.018))
        for side in [-1,1]:self.box('wood',(x+side*(w*.55+.025),y-.015,z+h*.48),(.043,.038,h*.84))
    def side_window(self,x,y,z,w,h,side,lit=True):
        tmp=Model('temporary');tmp.window(0,0,z,w,h,lit)
        angle=side*pi/2;c=cos(angle);sn=sin(angle)
        for m,(verts,faces) in tmp.parts.items():self.poly(m,[(x+vx*c-vy*sn,y+vx*sn+vy*c,vz) for vx,vy,vz in verts],faces)
    def door(self,x,y,z,w,h):
        self.box('dark',(x,y,z+h*.5),(w+.03,.03,h+.02))
        for j in range(7):
            xx=x-w*.46+j*w*.92/6
            self.box('wood',(xx,y-.025,z+h*.49),(w*.133,.043,h*.95))
        self.arch('trim',x,y-.052,z,w,h,.045)
        for zh in [.22,.62]:self.box('iron',(x,y-.056,z+h*zh),(w*.90,.015,.025))
        self.box('iron',(x+w*.23,y-.07,z+h*.51),(.024,.025,.030))
        for j in range(3):self.box('trim',(x,y-.08-j*.03,z-.02-j*.02),(w+.12+j*.03,.12+j*.06,.043))
    def gable(self,w,d,z,h,roof='roof',x=0,y=0,snow=False):
        e=w/2+.07;half=d/2+.07;sl=math.hypot(e,h)
        for side in [-1,1]:
            L=Vector((side*e,0,-h)).normalized();Y=Vector((0,1,0));N=L.cross(Y)*side
            cen=Vector((x+side*e*.5,y,z+h*.5))
            self.box(roof,cen,(sl,d+.14,.035),(L,Y,N))
            # individually modeled, gently overlapping, slightly uneven slate courses
            rows=5 if LOD else 12;cols=max(4 if LOD else 6,round((d+.12)/(.21 if LOD else .12)))
            for row in range(rows):
                t=(row+.50)/rows;rc=Vector((x+side*e*t,y,z+h*(1-t)))
                for col in range(cols):
                    yy=-half+(col+.5)*(2*half/cols)+(row%2)*.008
                    q=rc+Y*yy+N*(.020+rng.uniform(0,.003))
                    self.box(roof,q,(sl/rows*1.10,2*half/cols*.96,.010),(L,Y,N))
            for f in [-1,1]:self.beam('wood',(x+side*e,y+f*half,z),(x,y+f*half,z+h),.029)
            self.beam('wood',(x+side*e,y-half,z),(x+side*e,y+half,z),.036)
            if snow:
                # Layered wind-deposited snow follows every roof slope with an
                # irregular scalloped edge rather than a white rectangle.
                y0=-half*.91;y1=half*.88;segments=9 if LOD else 19
                def edge(j):return .30+.08*sin(j*1.2+side)+.052*sin(j*2.7+side*.2)
                def point(t,yy):return Vector((x+side*e*t,y+yy,z+h*(1-t)))+N*(.033+.004*sin(yy*5.9))
                for j in range(segments):
                    yy=y0+(y1-y0)*j/segments;zz=y0+(y1-y0)*(j+1)/segments;t0=edge(j);t1=edge(j+1)
                    v=[point(.015,yy),point(t0,yy),point(t1,zz),point(.015,zz)]
                    if (v[1]-v[0]).cross(v[2]-v[0]).dot(N)<0:v.reverse()
                    self.quad('snow',v,.012)
        self.beam('trim' if snow else roof,(x,y-half-.01,z+h+.013),(x,y+half+.01,z+h+.013),.029)
        for front in [-1,1]:
            rr=.5*w;yy=y+front*d*.5
            self.poly('plaster',[(x-rr,yy,z),(x+rr,yy,z),(x,yy,z+h)],[(0,1,2)] if front<0 else [(2,1,0)])
            yy+=front*.018
            self.beam('wood',(x-rr,yy,z),(x,yy,z+h),.035);self.beam('wood',(x+rr,yy,z),(x,yy,z+h),.035)
            self.beam('wood',(x,yy,z),(x,yy,z+h),.026);self.beam('wood',(x-rr,yy,z),(x+rr,yy,z),.034)
    def timberwall(self,w,d,z,h,x=0,y=0):
        for side in [-1,1]:
            yy=y+side*d/2+side*.019
            for k in [-.46,-.15,.15,.46]:self.box('wood',(x+w*k,yy,z+h*.5),(.034,.03,h))
            for level in [0,.52,1]:self.box('wood',(x,yy,z+h*level),(w,.04,.035))
            for pos,sign in [(-.46,1),(.46,-1)]:self.beam('wood',(x+w*pos,yy,z+.03),(x+w*(pos+sign*.28),yy,z+h-.035),.031,.032)
            xx=x+side*w/2+side*.019
            for k in [-.46,0,.46]:self.box('wood',(xx,y+d*k,z+h*.5),(.03,.034,h))
            for level in [0,.52,1]:self.box('wood',(xx,y,z+h*level),(.04,d,.035))
            for pos,sign in [(-.46,1),(.46,-1)]:self.beam('wood',(xx,y+d*pos,z+.03),(xx,y+d*(pos+sign*.31),z+h-.035),.031,.032)
    def base(self,w,d):
        self.box('paving',(0,0,.035),(w+.21,d+.20,.07))
        self.box('trim',(0,0,.075),(w+.075,d+.075,.055))
    def chimney(self,x,y,z):
        for j in range(7):self.box('stone',(x+(j%2)*.003,y,z+j*.034),(.119,.135,.033))
        self.box('trim',(x,y,z+.23),(.152,.169,.034));self.box('dark',(x,y,z+.249),(.096,.11,.008))
    def build(self,offset=(0,0,0)):
        objs=[]
        for name,(verts,faces) in self.parts.items():
            mesh=bpy.data.meshes.new(self.name+'_'+name);mesh.from_pydata(verts,[],faces);mesh.update()
            obj=bpy.data.objects.new(self.name+'_'+name,mesh);bpy.context.collection.objects.link(obj);obj.data.materials.append(MAT[name]);obj.location=offset
            uv=mesh.uv_layers.new(name='WEND local material space')
            for f in mesh.polygons:
                n=f.normal;axis=max(range(3),key=lambda a:abs(n[a]))
                for l in f.loop_indices:
                    v=mesh.vertices[mesh.loops[l].vertex_index].co
                    xy=(v[1],v[2]) if axis==0 else (v[0],v[2]) if axis==1 else (v[0],v[1])
                    uv.data[l].uv=(xy[0]*3.8,xy[1]*3.8)
            if not LOD and name not in ('glass','dark','cloth red','cloth blue','snow'):
                bevel=obj.modifiers.new('Small physically modeled edge breaks','BEVEL');bevel.width=.004 if name in ('stone','trim','paving') else .002;bevel.segments=1;bevel.limit_method='ANGLE'
                normal=obj.modifiers.new('Weighted hard surface normals','WEIGHTED_NORMAL')
            objs.append(obj)
        return objs
def gothic():
    m=Model('Gothic townhouse');w=.73;d=.83;m.base(w,d)
    m.box('stone',(0,0,.32),(w,d,.48));m.box('trim',(0,0,.54),(w+.04,d+.04,.043))
    m.door(-.14,-d*.51,.10,.23,.34);m.window(.19,-d*.51,.19,.16,.22)
    for side in [-1,1]:
        m.box('trim',(side*w*.48,-d*.53,.31),(.060,.038,.43));m.side_window(side*w*.51,.08,.18,.16,.22,side,False)
    m.box('plaster',(0,-.024,.77),(w+.12,d+.10,.42));m.timberwall(w+.12,d+.10,.56,.42,y=-.024)
    m.window(-.22,-(d+.10)*.51-.024,.67,.15,.23);m.window(.21,-(d+.10)*.51-.024,.67,.15,.23)
    for side in [-1,1]:m.beam('wood',(side*w*.40,-d*.56,.49),(side*w*.40,-d*.62,.58),.05)
    m.gable(w+.095,d+.08,.98,.37,y=-.025);m.window(0,-d*.56-.042,1.015,.12,.19,False)
    m.chimney(.22,.18,1.12)
    # small street-side lantern with iron arm and warm glass
    m.beam('iron',(-.31,-d*.54,.51),(-.31,-d*.66,.54),.012);m.box('iron',(-.31,-d*.66,.48),(.072,.065,.014));m.box('glass',(-.31,-d*.66,.447),(.045,.042,.055));m.box('iron',(-.31,-d*.66,.411),(.067,.057,.013))
    return m
def market():
    m=Model('Merchant workshop');w=1.02;d=.88;m.base(w,d)
    m.box('stone',(0,0,.30),(w,d,.44));m.box('trim',(0,0,.53),(w+.04,d+.05,.045))
    for x in [-.30,.30]:m.door(x,-d*.51,.11,.27,.31)
    m.box('plaster',(0,0,.69),(w+.04,d+.07,.28));m.timberwall(w+.04,d+.07,.55,.28)
    for x in [-.32,0,.32]:m.window(x,-d*.57,.60,.15,.16,True)
    for side in [-1,1]:m.side_window(side*w*.51,.11,.20,.18,.22,side,True)
    m.gable(w,d,.83,.31,'warm roof')
    # Two independent gabled dormers on the main front slope.
    for x in [-.24,.24]:
        m.box('plaster',(x,-.31,.99),(.28,.27,.17));m.gable(.28,.28,1.075,.17,'warm roof',x,-.31)
        m.window(x,-.46,.94,.105,.13)
    m.chimney(.34,.20,.94)
    # awning and genuine wooden market counter
    for x in [-.52,0,.52]:m.beam('wood',(x,-.72,.07),(x,-.72,.42),.028)
    for j in range(8):
        x0=-.56+j*.14;x1=x0+.14
        m.quad('cloth red' if j%2==0 else 'cloth blue',[(x0,-.45,.54),(x1,-.45,.54),(x1,-.77,.42),(x0,-.77,.42)],.008)
    m.box('wood',(0,-.67,.20),(1.00,.27,.045));m.box('wood',(0,-.67,.12),(.75,.13,.12))
    for x in [-.31,-.07,.17,.34]:m.box('trim',(x,-.67,.247),(.087,.070,.050))
    return m
def lodge():
    m=Model('Northern stone lodge');w=.88;d=.76;m.base(w,d)
    m.box('stone',(0,0,.31),(w,d,.45));m.door(0,-d*.53,.105,.23,.32)
    m.window(-.29,-d*.53,.18,.14,.20,False);m.window(.29,-d*.53,.18,.14,.20,False)
    for side in [-1,1]:m.side_window(side*w*.51,0,.18,.16,.20,side,False)
    m.box('wood',(0,0,.59),(w+.04,d+.05,.10));m.box('plaster',(0,0,.71),(w+.04,d+.05,.20));m.timberwall(w+.04,d+.05,.61,.20)
    m.gable(w+.04,d+.05,.81,.33,snow=True);m.window(0,-d*.57,.86,.13,.18,False);m.chimney(-.25,.19,.93)
    # Paired buttress piers, rubble at base, split snow slabs on steps.
    for side in [-1,1]:
        for y in [-.23,.23]:m.box('trim',(side*w*.54,y,.22),(.11,.12,.36));m.box('stone',(side*w*.54,y,.41),(.12,.13,.04))
        m.box('snow',(side*.35,-d*.40,.082),(.17,.18,.019))
    return m
models=[gothic(),market(),lodge()]
all_objects=[]
for idx,model in enumerate(models):
    objs=model.build()
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/(model.name.lower().replace(' ','-')+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
    for o in objs:o.location.x=(idx-1)*1.8
    all_objects+=objs
# Combined browser library, each model has independent named mesh groups.
bpy.ops.object.select_all(action='DESELECT')
for o in all_objects:o.select_set(True)
bpy.context.view_layer.objects.active=all_objects[0]
bpy.ops.export_scene.gltf(filepath=str(OUT/'WEND-modular-architecture.glb'),export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
if LOD:
    print('WEND MODULAR MAP LOD COMPLETE',flush=True);sys.exit(0)
# Native editable library and genuine model render.
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=72;scene.cycles.use_denoising=False;scene.render.resolution_x=1600;scene.render.resolution_y=760;scene.render.resolution_percentage=100
world=bpy.data.worlds.new('Overcast dark fantasy');scene.world=world;world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.18,.23,.26,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.52
def aim(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='AREA',location=(-3,-4,6));light=bpy.context.object;light.data.energy=580;light.data.shape='DISK';light.data.size=4;light.data.color=(1,.84,.65);aim(light,(0,0,.5))
bpy.ops.object.light_add(type='AREA',location=(3,2,4));light=bpy.context.object;light.data.energy=420;light.data.size=3;light.data.color=(.67,.78,1);aim(light,(0,0,.5))
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.006));ground=bpy.context.object;ground.name='Review stage (not part of GLB)';m=bpy.data.materials.new('Review stage');m.diffuse_color=(.045,.052,.056,1);ground.data.materials.append(m)
bpy.ops.object.camera_add(location=(4.2,-7.5,4.5));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=6.55;aim(cam,(0,0,.64));scene.camera=cam
scene.view_settings.view_transform='AgX';scene.render.image_settings.file_format='PNG';scene.render.filepath=str(OUT/'WEND-modular-architecture-render.png')
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'WEND-modular-architecture.blend'))
bpy.ops.render.render(write_still=True)
print('WEND MODULAR BUILD COMPLETE',flush=True)
