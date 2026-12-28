# Renderiza las cinco imágenes de ejemplo (no son fotos reales). Uso: Blender -b --python ejemplos.py -- modelos.glb carpeta
import bpy,sys,math,random
from mathutils import Vector, noise
glb,out=sys.argv[-2:]
D=bpy.data
def reset(sky,strength,sun=None,energy=4,color=(1,.75,.5),fog=0,sunang=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'
    try:
        pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='METAL'; pr.get_devices()
        for d in pr.devices: d.use=True
        s.cycles.device='GPU'
    except Exception as e: print('CPU',e)
    s.cycles.samples=72; s.cycles.use_denoising=True; s.render.resolution_x=1800; s.render.resolution_y=1350
    s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=90; s.view_settings.view_transform='AgX'
    w=D.worlds.new('w'); s.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ'); r=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],sep.inputs[0]); nt.links.new(sep.outputs[2],r.inputs[0]); nt.links.new(r.outputs[0],bg.inputs[0])
    r.color_ramp.elements[0].color=(*sky[0],1); r.color_ramp.elements[1].color=(*sky[1],1); r.color_ramp.elements[1].position=.55
    bg.inputs[1].default_value=strength
    if sun:
        l=D.lights.new('s','SUN'); l.energy=energy; l.color=color; l.angle=math.radians(sunang); o=D.objects.new('s',l); s.collection.objects.link(o)
        o.rotation_euler=(-Vector(sun)).to_track_quat('-Z','Y').to_euler()
    return s
M={}
def mat(n,c,rough=.8,emit=0):
    if n in D.materials: return D.materials[n]
    m=D.materials.new(n); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=rough
    if emit: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=emit
    return m
def mesh(name,V,F,m,smooth=True):
    me=D.meshes.new(name); me.from_pydata(V,[],F); o=D.objects.new(name,me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if smooth:
        for p in me.polygons:p.use_smooth=True
    return o
def ground(sz,n,h,m,sc=.08,c=(0,0)):
    V=[];F=[]
    for j in range(n+1):
        for i in range(n+1):
            x=c[0]+(i/n-.5)*sz;y=c[1]+(j/n-.5)*sz; V.append((x,y,h(x,y)))
    for j in range(n):
        for i in range(n): q=j*(n+1)+i;F.append((q,q+1,q+n+2,q+n+1))
    return mesh('g',V,F,m)
def nz(x,y,s): return noise.fractal(Vector((x*s,y*s,3)),1,2,5)
def cam(p,t,lens):
    s=bpy.context.scene;c=D.cameras.new('c');o=D.objects.new('c',c);s.collection.objects.link(o);s.camera=o;c.lens=lens;o.location=p
    o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
def box(sz,loc,m,rz=0,rx=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=(rx,0,rz));o=bpy.context.object;o.scale=sz;o.data.materials.append(m);return o
def cyl(p,q,r,m,r2=None,v=12):
    p,q=Vector(p),Vector(q);d=q-p
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(p+q)/2,rotation=d.to_track_quat('Z','Y').to_euler());o=bpy.context.object;o.data.materials.append(m);return o
def grass(n,area,m,hh=.4,skip=lambda x,y:False,h=lambda x,y:0):
    V=[];F=[]
    for _ in range(n):
        x=random.uniform(area[0],area[1]);y=area[2]+(area[3]-area[2])*random.random()**1.8
        if skip(x,y): continue
        z=h(x,y);a=random.uniform(0,6.28);l=hh*random.uniform(.5,1.4);w=.012+.004*y/8;dx=math.cos(a)*w;dy=math.sin(a)*w;lx=random.gauss(.1,.12)*l;ly=random.gauss(0,.12)*l
        q=len(V);V+=[(x-dx,y-dy,z-.02),(x+dx,y+dy,z-.02),(x+lx,y+ly,z+l)];F.append((q,q+1,q+2))
    mesh('grass',V,F,m,False)
def tree(x,y,H,m,leaf=None,seed=0,z=0):
    random.seed(seed)
    def br(p,d,l,r,k):
        q=p+d*l;cyl(p,q,r,m,r*.68,8 if k else 12)
        if k>=4:
            if leaf:
                for _ in range(3):
                    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=l*random.uniform(.35,.6),location=q+Vector([random.gauss(0,l*.4) for _ in range(3)]));bpy.context.object.data.materials.append(leaf)
            return
        for _ in range(3 if k<2 else 2):
            nd=(d+Vector((random.gauss(0,.5),random.gauss(0,.5),random.uniform(-.05,.35)))).normalized();br(q,nd,l*random.uniform(.6,.82),r*.66,k+1)
    br(Vector((x,y,z-.2)),Vector((random.gauss(0,.06),random.gauss(0,.06),1)).normalized(),H*.3,H*.028,0)
def glbimport(keep,loc,rot,sc=1):
    old=set(D.objects);bpy.ops.import_scene.gltf(filepath=glb);new=[o for o in D.objects if o not in old]
    root=[o for o in new if o.name.split('.')[0]==keep][0];kk={root,*root.children_recursive}
    for o in new:
        if o not in kk: D.objects.remove(o)
    root.location=loc;root.rotation_mode='XYZ';root.rotation_euler=(0,0,rot);root.scale=(sc,)*3
    C={'blanco':(.75,.72,.65),'lona':(.7,.62,.5),'gris':(.2,.17,.14),'negro':(.02,.02,.02),'vidrio':(.03,.04,.05),'luz':(1,.85,.6),'rojo':(.5,.02,.02)}
    for m in D.materials:
        k=m.name.split('.')[0]
        if k in C and m.use_nodes: 
            b=m.node_tree.nodes.get('Principled BSDF')
            if b: b.inputs['Base Color'].default_value=(*C[k],1);b.inputs['Metallic'].default_value=0;b.inputs['Roughness'].default_value=.1 if k=='vidrio' else .5
    return root
def sundisc(p,r,c,e): 
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=48,ring_count=24);bpy.context.object.data.materials.append(mat('disco',c,1,e))
def done(n):
    s=bpy.context.scene;s.render.filepath=f'{out}/{n}.jpg';bpy.ops.render.render(write_still=True);print('LISTO',n)

def molino():
    random.seed(1);s=reset(((1,.45,.18),(.10,.16,.34)),.9,(-.35,1,.16),5)
    h=lambda x,y:.25*nz(x,y,.12)
    ground(160,160,h,mat('t',(.16,.10,.05)),c=(0,60));grass(90000,(-22,22,1.2,45),mat('p',(.42,.27,.10)),.42,lambda x,y:abs(x-1.2-.05*y)<.8,h)
    m=mat('metal',(.05,.05,.05),.5);X,Y=-3.6,14;H=8.4
    for a,b in((-1,-1),(1,-1),(1,1),(-1,1)): cyl((X+a*1.0,Y+b*1.0,0),(X+a*.16,Y+b*.16,H),.05,m)
    for k in range(1,7):
        z=H*k/7;w=1-.84*k/7;w0=1-.84*(k-1)/7;z0=H*(k-1)/7
        for(a,b),(c,d)in(((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1))):
            cyl((X+a*w,Y+b*w,z),(X+c*w,Y+d*w,z),.025,m,v=6);cyl((X+a*w0,Y+b*w0,z0),(X+c*w,Y+d*w,z),.018,m,v=6)
    hub=Vector((X,Y-.5,H+.2));cyl(hub,hub+Vector((0,2.6,0)),.05,m)
    for i in range(18):
        a=i*math.tau/18;p=Vector((math.cos(a),0,math.sin(a)));t=Vector((-math.sin(a),.35,math.cos(a)));A=hub+p*.45;B=hub+p*1.75
        mesh('b',[A-t*.05,A+t*.07,B+t*.24,B-t*.2],[(0,1,2,3)],m,False)
    mesh('cola',[hub+Vector((0,2.2,-.1)),hub+Vector((0,3.6,-.5)),hub+Vector((0,3.6,.6)),hub+Vector((0,2.2,.15))],[(0,1,2,3)],m,False)
    cyl((X+3.0,Y+1,0),(X+3.0,Y+1,1.5),1.5,mat('tanque',(.3,.3,.3),.4),v=40)
    w=mat('cal',(.75,.70,.62));r=mat('chapa',(.22,.10,.07));box((6,4,2.8),(7.5,22,1.4),w);mesh('r',[(4.1,19.6,2.75),(10.9,19.6,2.75),(10.9,24.4,2.75),(4.1,24.4,2.75),(4.1,22,4.3),(10.9,22,4.3)],[(0,1,5,4),(2,3,4,5),(1,2,5),(3,0,4)],r,False)
    box((.9,.1,2),(7,19.98,1),mat('puerta',(.05,.03,.02)));box((.9,.1,.9),(9,19.98,1.6),mat('vent',(1,.6,.2),1,6))
    tree(11,17,7,mat('tronco',(.05,.035,.025)),mat('hoja',(.05,.07,.02)),4);tree(-13,30,9,mat('tronco',(.05,.035,.025)),mat('hoja',(.05,.07,.02)),7)
    for i in range(14): cyl((-1.6+.07*i*3,4+i*3,0),(-1.6+.07*i*3,4+i*3,1.2),.06,mat('poste',(.09,.06,.04)))
    for z in(.5,.8,1.08): cyl((-1.6,4,z),(-1.6+.07*39,43,z),.008,m,v=5)
    sundisc((-26,150,20),6.5,(1,.62,.3),14);cam((1.2,0,1.6),(.2,14,3.6),24);done('molino')
def galeria():
    random.seed(2);s=reset(((1,.8,.55),(.35,.5,.8)),1.1,(-.75,.55,.52),7,(1,.85,.65),sunang=.6)
    w=mat('cal',(.72,.66,.56));wood=mat('madera',(.12,.06,.03));ti=mat('b1',(.35,.10,.06));t2=mat('b2',(.6,.52,.42))
    for i in range(-6,7):
        for j in range(0,18): box((.49,.49,.04),(i*.5,j*.5,-.02),ti if(i+j)%2 else t2)
    box((.2,12,3.4),(3.1,4.5,1.7),w);box((7,.2,3.4),(0,9.1,1.7),w);box((1.1,.1,2.2),(-.6,9.0,1.1),mat('osc',(.01,.01,.01)));box((.1,1.0,2.2),(3.0,5.4,1.1),wood);box((.08,.9,1.0),(3.0,3.2,1.7),mat('vent2',(.03,.04,.06),.1))
    for j in range(5): cyl((-3,j*2.1+.3,0),(-3,j*2.1+.3,3),.09,wood)
    box((.16,11,.18),(-3,4.5,3),wood)
    for j in range(24): box((6.4,.07,.12),(0,j*.42,3.18),wood)
    for j in range(170):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.09,.22),location=(random.uniform(-3.3,1.2),random.uniform(1,9),3.3+random.uniform(-.25,.2)));bpy.context.object.scale=(1,1,.25);bpy.context.object.data.materials.append(mat('parra',(.09,.15,.03)))
    box((1.0,1.7,.06),(.7,4.4,.76),wood)
    for a in(-1,1):
        for b in(-1,1): cyl((.7+a*.42,4.4+b*.75,0),(.7+a*.42,4.4+b*.75,.75),.035,wood)
    def silla(x,y,r):
        c=math.cos(r);n=math.sin(r);f=lambda a,b,z:(x+a*c-b*n,y+a*n+b*c,z)
        for a in(-.2,.2):
            cyl(f(a,-.2,0),f(a,-.2,.46),.02,wood);cyl(f(a,.2,0),f(a,.24,1.0),.02,wood)
        box((.46,.46,.05),(x,y,.47),wood,r);box((.42,.03,.12),f(0,.23,.9),wood,r);box((.42,.03,.1),f(0,.22,.68),wood,r)
    silla(-.35,4.2,1.7);silla(1.7,4.9,-1.4);silla(-1.7,2.7,2.5)
    glbimport('telefono',(.7,4.0,.79),math.pi+.35,1.35)
    cyl((.75,4.95,.79),(.75,4.95,1.03),.07,mat('jarra',(.75,.75,.7),.2),.05,24)
    ground(120,60,lambda x,y:-.2+.2*nz(x,y,.1),mat('t',(.25,.2,.08)),c=(-30,30));tree(-9,12,6,mat('tronco',(.05,.035,.025)),mat('hoja',(.07,.11,.03)),3)
    cam((-.7,-.4,1.6),(.15,5,1.25),22);done('galeria')
def costa():
    random.seed(3);s=reset(((.95,.72,.55),(.12,.28,.6)),.9,(.3,1,.3),4)
    def sea(x,y):
        a=max(0,min(1,(y-7)/10));return -.25+a*(.16*math.sin(y*.75+1.2*nz(x,y,.05)*2)+.10*nz(x,y,.7)+.28*math.exp(-((y-13-1.2*nz(x,0,.1))**2)/.5))
    ground(170,520,sea,mat('mar',(.02,.06,.09),.12),c=(0,90))
    ground(60,300,lambda x,y:.42-.062*y+.05*nz(x,y,.5)+.012*nz(x,y,4),mat('arena',(.55,.40,.25)),c=(0,0))
    for i in range(260):
        x=random.uniform(-16,16);y=11.4+.5*nz(x,0,.25)+random.gauss(0,.18);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.05,.2),location=(x,y,-.17));bpy.context.object.scale=(2.5,1,.3);bpy.context.object.data.materials.append(mat('espuma',(.95,.95,.95),1,.5))
    cyl((-2.1,6.2,0),(-1.8,6.4,2.3),.03,mat('palo',(.8,.8,.8)));rj=mat('rj',(.75,.05,.03));bl=mat('bl',(.9,.88,.8))
    for i in range(12):
        a=i*math.tau/12;b=(i+1)*math.tau/12;c=Vector((-1.78,6.4,2.4))
        mesh('s',[c,c+Vector((1.35*math.cos(a),1.35*math.sin(a),-.5-.1*math.cos(a))),c+Vector((1.35*math.cos(b),1.35*math.sin(b),-.5-.1*math.cos(b)))],[(0,1,2)],rj if i%2 else bl,False)
    box((.8,1.7,.02),(-1.9,5.0,.13),rj,.1);bpy.ops.mesh.primitive_uv_sphere_add(radius=.2,location=(.4,5.6,.27));bpy.context.object.data.materials.append(bl)
    glbimport('gol',(3.6,7.2,.02),2.25)
    sundisc((36,190,52),7,(1,.8,.6),16);cam((.3,0,1.75),(.4,14,1.9),25);done('costa')
def monte():
    random.seed(5);s=reset(((.85,.88,.9),(.55,.65,.75)),1.0,(.1,1,.35),3,(1,.95,.85),sunang=6)
    ground(120,160,lambda x,y:.2*nz(x,y,.2)-.12*math.exp(-(abs(x-.03*y)-.8)**2/.05),mat('t',(.12,.08,.05)),c=(0,40))
    grass(45000,(-18,18,1.5,40),mat('p',(.18,.18,.07)),.3,lambda x,y:abs(x-.03*y)<1.4)
    m=mat('tronco',(.035,.028,.022));l=mat('hoja',(.035,.05,.02));k=0
    for y in range(4,44,5):
        for sd in(-1,1):
            k+=1;tree(sd*random.uniform(2.9,5.5)+.03*y,y+random.uniform(-1,1),random.uniform(6.5,10),m,l if k%3 else None,k*3+1)
    glbimport('carreta',(.5,17,0),math.pi+.12)
    v=D.materials.new('niebla');v.use_nodes=True;nt=v.node_tree;nt.nodes.clear();a=nt.nodes.new('ShaderNodeVolumeScatter');a.inputs['Density'].default_value=.028;ou=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(a.outputs[0],ou.inputs['Volume']);box((90,90,24),(0,44.5,11),v)
    cam((0,0,1.6),(.4,14,2.5),24);done('monte')
def ruta():
    random.seed(8);s=reset(((.10,.13,.25),(.01,.015,.05)),.7,(.4,-.5,.5),.12,(.6,.7,1))
    ground(200,80,lambda x,y:-.06+.1*nz(x,y,.1),mat('t',(.09,.07,.05)),c=(0,80));box((7,200,.04),(-2.2,90,0),mat('asf',(.045,.045,.05),.45))
    ln=mat('ln',(.9,.85,.7),.6)
    for i in range(40): box((.12,2.2,.01),(-2.2,i*5,.03),ln)
    for x in(-5.5,1.1): box((.1,200,.01),(x,90,.03),ln)
    w=mat('cal',(.75,.72,.68));lu=mat('neon',(1,.93,.8),1,22);r=mat('rjo',(.6,.03,.02));box((8,4,3.2),(8.2,17,1.6),w);box((8.4,.2,.45),(8.2,14.9,3.3),r);box((7,.3,.4),(4.6,11,4.4),r);box((7.2,6,.25),(4.6,11,4.2),w)
    for x in(1.7,7.6): cyl((x,9.5,0),(x,9.5,4.1),.12,w)
    for x in(2.4,4.6,6.8): box((1.3,.25,.06),(x,10.5,4.03),lu)
    for x in(6,8.2,10.4): box((1.4,.1,1.5),(x,14.98,1.6),mat('vid',(1,.72,.4),1,5))
    for x in(3.6,5.6): box((.6,.45,1.6),(x,11,.8),r);box((.45,.05,.4),(x,10.76,1.25),lu)
    glbimport('kombi',(2.4,9.0,0),math.pi-.25)
    for i in range(9):
        cyl((-7.5,6+i*13,0),(-7.5,6+i*13,7),.11,mat('poste',(.07,.05,.04)));box((2,.1,.1),(-7.5,6+i*13,6.5),mat('poste',(0,0,0)))
        for x in(-8.4,-7.5,-6.6):
            for q in range(6):
                f=lambda u:(x,6+(i+u)*13,6.6-2.2*u*(1-u));cyl(f(q/6),f((q+1)/6),.012,mat('poste',(0,0,0)),v=4)
    cam((-1.2,0,1.6),(1.6,10,2.1),24);done('ruta')
for f in(molino,galeria,costa,monte,ruta): f()
