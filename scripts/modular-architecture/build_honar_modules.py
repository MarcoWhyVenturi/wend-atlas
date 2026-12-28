"""Original WEND modular medieval architecture. Blender 4.x; authored by
procedural mesh design with WEND's existing material maps. No external meshes.
Usage: blender -b -t 4 --python build_modular.py"""
import bpy, math, random, sys, os
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
ROOT=Path(os.environ['WEND_HONAR_OUT']);LOD=True;OUT=ROOT;OUT.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
rng=random.Random(81319)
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
mat('stone','a58968','masonry');mat('trim','c7ac81','trim');mat('roof','354148','slate',.83);mat('warm roof','9b4b28','slate_warm',.86);mat('wood','503828','oak');mat('plaster','ceb48f','plaster');mat('paving','a08767','paving');mat('dark','181b19');mat('glass','b88c43',rough=.28,emissive=.12);mat('iron','4b4b42',rough=.53,metal=.52);mat('cloth red','703d35',rough=.96);mat('cloth blue','4d6469',rough=.96);mat('snow','bacbd2',rough=.92)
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

def round_arch(m,x,y,z,w,h):
    radius=w*.5;spring=h-radius;segments=10
    for side in [-1,1]:
        m.box('trim',(x+side*radius,y,z+spring*.5),(.032,.035,spring))
    for i in range(segments):
        a=pi*i/segments;b=pi*(i+1)/segments
        pts=[(x+cos(t)*r,y-.017,z+spring+sin(t)*r) for t,r in [(a,radius),(b,radius),(b,radius+.027),(a,radius+.027)]]
        m.quad('trim',pts,.024)
    m.box('trim',(x,y,z-.010),(w+.075,.058,.025))
def warm_window(m,x,y,z,w,h,lit=True,side=False):
    part=Model('temp')
    part.box('dark',(0,0,z+h*.5),(w+.012,.016,h+.01))
    part.box('glass' if lit else 'dark',(0,-.011,z+h*.51),(w*.70,.011,h*.78))
    round_arch(part,0,-.017,z,w,h)
    part.box('trim',(0,-.035,z+h*.5),(.012,.015,h*.85))
    part.box('trim',(0,-.035,z+h*.50),(w*.73,.015,.012))
    for matname,(verts,faces) in part.parts.items():
        angle=(pi/2 if side==1 else -pi/2) if side else 0
        c,s=cos(angle),sin(angle)
        m.poly(matname,[(x+vx*c-vy*s,y+vx*s+vy*c,vz) for vx,vy,vz in verts],faces)
def hip_roof(m,w,d,z,rise,x=0,y=0):
    a=w*.5+.06;b=d*.5+.06;ridge=(a-b)*.55
    # Four genuine roof slopes and individually folded, overlapping terracotta
    # courses. The silhouette remains shallow and unlike the northern gables.
    pts=[Vector((x-a,y-b,z)),Vector((x+a,y-b,z)),Vector((x+a,y+b,z)),Vector((x-a,y+b,z))]
    top=[Vector((x-ridge,y,z+rise)),Vector((x+ridge,y,z+rise))]
    slopes=[(pts[0],pts[1],top[1],top[0]),(pts[2],pts[3],top[0],top[1]),(pts[1],pts[2],top[1],top[1]),(pts[3],pts[0],top[0],top[0])]
    for s,(ll,rr,ur,ul) in enumerate(slopes):
        # The final two triangular slopes end at a very short apex segment.
        if (ur-ul).length<.001:ur=ur+(rr-ll).normalized()*.004;ul=ul-(rr-ll).normalized()*.004
        outer=(rr-ll).normalized();up=((ul+ur)*.5-(ll+rr)*.5).normalized();normal=outer.cross(up).normalized()
        if normal.z<0:normal=-normal
        m.quad('warm roof',[ll,rr,ur,ul],.024)
        rows=5;cols=6 if s<2 else 4
        for row in range(rows):
            t0=row/rows;t1=min(1,(row+1.05)/rows)
            l0=ll.lerp(ul,t0);r0=rr.lerp(ur,t0);l1=ll.lerp(ul,t1);r1=rr.lerp(ur,t1)
            for k in range(cols):
                a0=k/cols;a1=(k+.94)/cols
                v=[l0.lerp(r0,a0),l0.lerp(r0,a1),l1.lerp(r1,a1),l1.lerp(r1,a0)]
                v=[p+normal*(.008+rng.random()*.002) for p in v]
                if (v[1]-v[0]).cross(v[2]-v[0]).dot(normal)<0:v.reverse()
                m.quad('warm roof',v,.008)
        m.beam('warm roof',ll,rr,.025)
    m.beam('warm roof',top[0],top[1]+Vector((.005,0,0)),.030)
def porch(m,w,y,z,n):
    pitch=w/n
    for i in range(n+1):
        x=-w*.5+i*pitch
        m.box('stone',(x,y,z+.19),(.055,.065,.38));m.box('trim',(x,y,z+.015),(.085,.082,.035));m.box('trim',(x,y,z+.37),(.080,.083,.028))
    for i in range(n):round_arch(m,-w*.5+(i+.5)*pitch,y-.025,z+.055,pitch*.72,.29)
    m.box('stone',(0,y,z+.39),(w+.07,.12,.064));m.box('trim',(0,y,z+.429),(w+.11,.155,.030))
def honar_house():
    m=Model('Honar courtyard house');w=.84;d=.74;m.base(w,d)
    m.box('stone',(0,0,.36),(w,d,.51));m.box('trim',(0,0,.61),(w+.04,d+.04,.042))
    m.door(0,-d*.51,.11,.23,.31)
    for x in [-.255,.255]:warm_window(m,x,-d*.51,.23,.135,.21,True)
    for side in [-1,1]:warm_window(m,side*w*.51,.05,.23,.14,.20,True,side)
    hip_roof(m,w,d,.63,.18)
    porch(m,.66,-d*.67,.092,3)
    hip_roof(m,.76,.19,.532,.055,0,-d*.61)
    for x in [-.37,.37]:
        m.box('paving',(x,-d*.65,.11),(.105,.10,.060));m.box('plaster',(x,-d*.65,.14),(.075,.075,.024))
    m.chimney(.25,.15,.69)
    return m
def honar_lodge():
    m=Model('Honar terracotta lodge');w=.76;d=.83;m.base(w,d)
    m.box('stone',(0,0,.34),(w,d,.46))
    m.box('trim',(0,0,.57),(w+.055,d+.05,.038))
    m.box('plaster',(0,0,.73),(w,d,.30))
    m.box('trim',(0,0,.90),(w+.055,d+.055,.040))
    m.door(-.12,-d*.51,.10,.22,.31)
    warm_window(m,.22,-d*.51,.19,.14,.20,True)
    for x in [-.235,0,.235]:warm_window(m,x,-d*.51,.65,.112,.18,True)
    for side in [-1,1]:
        for z in [.20,.63]:warm_window(m,side*w*.51,.02,z,.14,.19,True,side)
        for y in [-d*.48,d*.48]:m.box('trim',(side*w*.48,y,.48),(.050,.05,.80))
    hip_roof(m,w,d,.92,.165)
    # Courtyard balcony and shallow stone canopy, without half-timbered
    # framing, preserve the southern architectural vocabulary.
    m.box('stone',(0,-d*.64,.15),(.56,.24,.10));m.box('trim',(0,-d*.64,.21),(.58,.25,.025));m.box('trim',(0,-d*.77,.25),(.56,.036,.075))
    for x in [-.23,.23]:m.box('trim',(x,-d*.74,.48),(.052,.053,.51))
    hip_roof(m,.60,.24,.75,.07,0,-d*.64)
    m.chimney(-.23,.17,.97)
    return m
def build_and_render(models,stem,stage_title):
    objects=[]
    for idx,model in enumerate(models):
        objs=model.build(((idx-.5)*1.45,0,0));objects+=objs
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(OUT/(stem+'.glb')),export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(stem+'.blend')))
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=False;scene.render.resolution_x=1200;scene.render.resolution_y=760;scene.render.resolution_percentage=100
    world=bpy.data.worlds.new(stage_title);scene.world=world;world.use_nodes=True;world.node_tree.nodes.get('Background').inputs[0].default_value=(.20,.23,.26,1);world.node_tree.nodes.get('Background').inputs[1].default_value=.52
    def aim(obj,point):obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
    bpy.ops.object.light_add(type='AREA',location=(-3,-4,6));light=bpy.context.object;light.data.energy=580;light.data.size=4;light.data.color=(1,.84,.65);aim(light,(0,0,.5))
    bpy.ops.object.light_add(type='AREA',location=(3,2,4));light=bpy.context.object;light.data.energy=420;light.data.size=3;light.data.color=(.67,.78,1);aim(light,(0,0,.5))
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.006));ground=bpy.context.object;m=bpy.data.materials.new('Review stage');m.diffuse_color=(.06,.075,.085,1);ground.data.materials.append(m)
    bpy.ops.object.camera_add(location=(3.5,-6.0,3.4));cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=3.7;aim(cam,(0,0,.55));scene.camera=cam;scene.view_settings.view_transform='AgX'
    scene.render.filepath=str(OUT/(stem+'-render.png'));bpy.ops.render.render(write_still=True)

if __name__=="__main__":
    build_and_render([honar_house(),honar_lodge()],"WEND-honar-district-modules","Honar sunlight")
