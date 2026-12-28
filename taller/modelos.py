# Modela teléfono, animales y vehículos. Uso: Blender -b --python modelos.py -- salida.glb
import bpy, sys, math
from mathutils import Vector
out=sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
C=bpy.context
mats={}
def mat(n):
    if n not in mats:
        m=bpy.data.materials.new(n); mats[n]=m
    return mats[n]
def setmat(o,n): o.data.materials.clear(); o.data.materials.append(mat(n)); return o
def smooth(o,ang=.7):
    for p in o.data.polygons: p.use_smooth=True
    return o
def apply(o):
    C.view_layer.objects.active=o
    for x in C.selected_objects: x.select_set(False)
    o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def bev(o,w,s=3):
    m=o.modifiers.new('b','BEVEL'); m.width=w; m.segments=s; m.limit_method='ANGLE'; m.angle_limit=.5
    m.harden_normals=False
    return smooth(apply(o))
def box(sz,loc,m,b=0.02,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc,rotation=rot); o=C.object; o.scale=sz
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if b: bev(o,b)
    return setmat(o,m)
def cyl(p,q,r,m,r2=None,v=20):
    p,q=Vector(p),Vector(q); d=q-p
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(p+q)/2,rotation=d.to_track_quat('Z','Y').to_euler())
    return smooth(setmat(C.object,m))
def ball(p,r,m,s=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=p,segments=24,ring_count=14); o=C.object; o.scale=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return smooth(setmat(o,m))
def torus(p,R,r,m,ax='X'):
    bpy.ops.mesh.primitive_torus_add(location=p,major_radius=R,minor_radius=r,major_segments=48,minor_segments=8,rotation=(0,math.pi/2,0) if ax=='X' else (0,0,0))
    return smooth(setmat(C.object,m))
def prism(pts,x0,x1,m,b=.03,top=None):
    """perfil (y,z) extruido en X; top=(zmin,zmax,estrechamiento)"""
    n=len(pts); V=[]
    for x in (x0,x1):
        for y,z in pts:
            k=1
            if top and z>top[0]: k=1-top[2]*(z-top[0])/(top[1]-top[0])
            V.append((x*k,y,z))
    F=[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); o=bpy.data.objects.new('p',me); C.collection.objects.link(o)
    C.view_layer.objects.active=o
    for q in C.selected_objects: q.select_set(False)
    o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if b: bev(o,b)
    return setmat(o,m)
def join(name,obs,origin=(0,0,0),parent=None):
    for q in C.selected_objects: q.select_set(False)
    for o in obs: o.select_set(True)
    C.view_layer.objects.active=obs[0]
    if len(obs)>1: bpy.ops.object.join()
    o=C.object; o.name=name
    C.scene.cursor.location=origin; bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    if parent:
        o.parent=parent; o.matrix_parent_inverse=parent.matrix_world.inverted()
    C.view_layer.update()
    return o
def organic(name,caps,m,voxel=.022,origin=(0,0,0),parent=None,it=8):
    """funde cápsulas (p,q,r1,r2) en un volumen continuo"""
    obs=[]
    for p,q,a,b in caps:
        p,q=Vector(p),Vector(q)
        if (q-p).length>1e-4: obs.append(cyl(p,q,a,m,b,18))
        obs+= [ball(p,a,m),ball(q,b,m)]
    o=join(name,obs)
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=voxel
    s=o.modifiers.new('s','SMOOTH'); s.iterations=it; s.factor=.5
    apply(o); smooth(o); setmat(o,m)
    return join(name,[o],origin,parent)
def empty(name,loc=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None); C.collection.objects.link(o); o.location=loc
    C.view_layer.update()
    if parent: o.parent=parent; o.matrix_parent_inverse=parent.matrix_world.inverted()
    C.view_layer.update(); return o

# ---------- teléfono de disco ----------
tel=empty('telefono')
prof=[(-.10,0),(.11,0),(.115,.025),(.03,.105),(-.055,.125),(-.10,.10)]
obs=[prism(prof,-.115,.115,'negro',.014,top=(0,.125,.28))]
for x in (-.06,.06):
    obs+=[box((.022,.075,.035),(x,-.022,.135),'negro',.006),box((.022,.014,.03),(x,.018,.158),'negro',.004),box((.022,.014,.03),(x,-.062,.158),'negro',.004)]
nrm=Vector((0,.08,.085)).normalized(); c=Vector((0,.074,.068))+nrm*.004
def disc(r,h,m,off=0):
    return cyl(c+nrm*off,c+nrm*(off+h),r,m,v=40)
obs+=[disc(.066,.006,'gris'),]
base=join('tel_base',obs,(0,0,0),tel)
up=Vector((1,0,0)); up2=nrm.cross(up)
o2=[disc(.060,.006,'blanco',.008),disc(.024,.004,'negro',.0135)]
for i in range(10):
    a=math.radians(60+i*28); p=c+nrm*.0135+(up*math.cos(a)+up2*math.sin(a))*.045
    o2.append(cyl(p,p+nrm*.002,.0092,'negro',v=16))
join('tel_disco',o2,c,tel)
h=[]
arc=[(-.105,0),(-.06,.022),(0,.03),(.06,.022),(.105,0)]
caps=[((arc[i][0],0,arc[i][1]),(arc[i+1][0],0,arc[i+1][1]),.0155,.0155) for i in range(4)]
g=organic('tubo_m',caps,'negro',.005,it=4)
h=[g]
for s in (-1,1):
    h+=[cyl((s*.108,0,.008),(s*.112,0,-.032),.018,'negro',.031,28),cyl((s*.112,0,-.032),(s*.1128,0,-.042),.032,'negro',.030,28),cyl((s*.1128,0,-.042),(s*.1130,0,-.044),.022,'gris',v=24)]
hs=join('tel_tubo',h,(0,0,0)); hs.location=(0,-.022,.178); hs.parent=tel

# ---------- animales ----------
def animal(name,buey=False,x=0,y=0):
    A=empty(name)
    if not buey:
        caps=[((0,-.5,1.18),(0,.42,1.16),.30,.27),((0,-.62,1.24),(0,-.45,1.18),.27,.3),((0,.5,1.2),(0,.6,1.05),.25,.2),
              ((0,.5,1.32),(0,.98,1.78),.21,.125),((0,.96,1.84),(0,1.18,1.68),.125,.11),((0,1.18,1.68),(0,1.42,1.46),.10,.068),
              ((.06,.92,1.92),(.075,.93,2.06),.035,.012),((-.06,.92,1.92),(-.075,.93,2.06),.035,.012),
              ((0,-.86,1.34),(0,-1.0,1.05),.055,.075),((0,-1.0,1.05),(0,-1.04,.62),.075,.03),
              ((.12,-.6,1.15),(.14,-.58,.95),.2,.15),((-.12,-.6,1.15),(-.14,-.58,.95),.2,.15),((.12,.42,1.1),(.13,.42,.92),.17,.12),((-.12,.42,1.1),(-.13,.42,.92),.17,.12)]
        hip=.95; legs=[('di',.13,.42),('dd',-.13,.42),('ti',.14,-.6),('td',-.14,-.6)]; r=(.105,.062,.045,.05)
    else:
        caps=[((0,-.65,1.12),(0,.55,1.1),.36,.36),((0,-.8,1.18),(0,-.6,1.14),.28,.34),((0,.5,1.4),(0,.75,1.15),.22,.3),
              ((0,.8,1.2),(0,1.15,1.22),.24,.17),((0,1.18,1.24),(0,1.52,.98),.155,.10),((.13,1.14,1.28),(.27,1.12,1.24),.045,.02),((-.13,1.14,1.28),(-.27,1.12,1.24),.045,.02),
              ((.09,1.16,1.38),(.34,1.2,1.42),.036,.03),((.34,1.2,1.42),(.46,1.26,1.66),.03,.01),((-.09,1.16,1.38),(-.34,1.2,1.42),.036,.03),((-.34,1.2,1.42),(-.46,1.26,1.66),.03,.01),
              ((0,-1.05,1.3),(0,-1.14,.6),.03,.022),((0,-1.14,.6),(0,-1.15,.42),.045,.02),((0,.72,.95),(0,.95,.9),.14,.08),
              ((.16,-.75,1.0),(.17,-.72,.8),.2,.13),((-.16,-.75,1.0),(-.17,-.72,.8),.2,.13),((.16,.5,1.0),(.17,.5,.78),.17,.12),((-.16,.5,1.0),(-.17,.5,.78),.17,.12)]
        hip=.8; legs=[('di',.17,.5),('dd',-.17,.5),('ti',.17,-.74),('td',-.17,-.74)]; r=(.12,.078,.058,.07)
    organic(name+'_cuerpo',caps,'blanco',.026,parent=A)
    for n,lx,ly in legs:
        k=hip*.5
        t=organic(f'{name}_{n}',[((lx,ly,hip),(lx,ly,k),r[0],r[1])],'blanco',.02,(lx,ly,hip),A)
        organic(f'{name}_{n}_b',[((lx,ly,k),(lx,ly,.1),r[1],r[2]),((lx,ly,.1),(lx,ly+.03,.035),r[2],r[3])],'blanco',.018,(lx,ly,k),t)
    return A
# ---------- ruedas ----------
def rueda(name,p,R,spokes,m='blanco',w=.05,parent=None):
    o=[torus((0,0,0),R-.03,w*.62,m),cyl((-.10,0,0),(.10,0,0),.075,m)]
    for i in range(spokes):
        a=i*math.tau/spokes; o.append(cyl((0,.05*math.cos(a),.05*math.sin(a)),(0,(R-.04)*math.cos(a),(R-.04)*math.sin(a)),.02,m,v=8))
    x=join(name,o); x.location=p; x.parent=parent; return x
def neumatico(name,p,R,W,parent):
    s=1 if p[0]>0 else -1
    o=[cyl((-W/2,0,0),(W/2,0,0),R,'negro',v=40),cyl((s*W/2,0,0),(s*(W/2+.012),0,0),R*.62,'blanco',v=32)]
    for i in range(8):
        a=i*math.tau/8; o.append(cyl((s*(W/2+.012),R*.44*math.cos(a),R*.44*math.sin(a)),(s*(W/2+.016),R*.44*math.cos(a),R*.44*math.sin(a)),R*.08,'negro',v=12))
    x=join(name,o); x.location=p; x.parent=parent; return x

# ---------- sulky ----------
S=empty('sulky')
o=[cyl((-.72,0,.74),(.72,0,.74),.03,'gris'),box((.95,.42,.07),(0,-.02,1.16),'blanco',.02),box((.95,.05,.42),(0,-.25,1.40),'blanco',.02,(-.18,0,0)),
   box((.85,.5,.04),(0,.48,.78),'gris',.01),box((.85,.03,.34),(0,.74,.96),'blanco',.01,(.25,0,0))]
for s in (-1,1):
    o+=[cyl((s*.38,-.25,.95),(s*.36,.7,.95),.03,'blanco'),cyl((s*.36,.7,.95),(s*.36,1.2,1.08),.03,'blanco'),cyl((s*.36,1.2,1.08),(s*.33,3.05,1.12),.03,'blanco'),
        cyl((s*.45,-.02,.76),(s*.45,-.02,1.14),.02,'gris'),cyl((s*.48,-.2,1.2),(s*.48,.12,1.36),.018,'blanco')]
    o.append(ball((s*.52,.72,1.12),.06,'luz'))
join('sulky_c',o,parent=S)
rueda('sulky_rueda1',(.68,0,.74),.74,14,parent=S); rueda('sulky_rueda2',(-.68,0,.74),.74,14,parent=S)
cab=animal('caballo'); cab.location=(0,2.2,0); cab.parent=S
# ---------- carreta ----------
K=empty('carreta')
o=[box((1.25,3.0,.10),(0,-.1,1.15),'gris',.02),cyl((0,1.3,1.1),(0,4.35,1.22),.05,'blanco'),cyl((-.95,4.15,1.52),(.95,4.15,1.52),.055,'blanco'),cyl((-.8,0,1.02),(.8,0,1.02),.06,'gris'),cyl((0,4.15,1.22),(0,4.15,1.52),.03,'blanco')]
for s in (-1,1):
    o.append(box((.05,3.0,.08),(s*.62,-.1,1.62),'blanco',.01))
    for i in range(9): o.append(cyl((s*.62,-1.5+i*.35,1.2),(s*.62,-1.5+i*.35,1.62),.02,'blanco',v=8))
N=14; V=[];F=[]
for j,y in enumerate((-1.75,-1.0,-.1,.8,1.45)):
    for i in range(N+1):
        a=math.pi*i/N; sag=.03*math.cos(j*math.pi)
        V.append((.68*math.cos(a),y,1.62+(1.0-sag)*math.sin(a)**.8))
for j in range(4):
    for i in range(N): q=j*(N+1)+i; F.append((q,q+1,q+N+2,q+N+1))
me=bpy.data.meshes.new('t'); me.from_pydata(V,[],F); t=bpy.data.objects.new('t',me); C.collection.objects.link(t)
sl=t.modifiers.new('s','SOLIDIFY'); sl.thickness=.03; apply(t); smooth(t); setmat(t,'lona'); o.append(t)
o.append(ball((0,1.62,1.95),.09,'luz'))
join('carreta_c',o,parent=K)
rueda('carreta_rueda1',(.8,0,1.02),1.02,12,w=.08,parent=K); rueda('carreta_rueda2',(-.8,0,1.02),1.02,12,w=.08,parent=K)
for n,x in (('buey1',.5),('buey2',-.5)):
    b=animal(n,True); b.location=(x,3.4,0); b.parent=K
# ---------- Volkswagen Gol de los 90 ----------
G=empty('gol')
low=[(-1.86,.30),(1.80,.30),(1.90,.40),(1.88,.66),(1.80,.74),(.86,.90),(-1.80,.94),(-1.90,.80),(-1.90,.42)]
o=[prism(low,-.80,.80,'blanco',.035,top=(.5,.94,.05)),
   prism([(.90,.88),(.22,1.36),(-1.30,1.36),(-1.82,.92)],-.755,.755,'vidrio',.02,top=(.9,1.36,.17)),
   prism([(.28,1.335),(.20,1.385),(-1.26,1.385),(-1.36,1.335)],-.66,.66,'blanco',.02)]
for s in (-1,1):
    for (y0,z0),(y1,z1) in (((.90,.89),(.24,1.35)),((-.30,.9),(-.34,1.35)),((-1.05,.9),(-1.12,1.35)),((-1.82,.92),(-1.32,1.35))):
        o.append(cyl((s*.765,y0,z0),(s*.645,y1,z1),.034,'blanco',v=8))
    o+=[box((.36,.05,.17),(s*.55,1.875,.60),'luz',.02),box((.16,.05,.15),(s*.735,1.83,.60),'gris',.02),box((.30,.05,.17),(s*.60,-1.895,.76),'rojo',.02),
        box((.10,.12,.10),(s*.86,.62,.98),'negro',.03),box((.012,3.1,.05),(s*.81,-.05,.56),'negro',.004)]
    for y in (1.22,-1.18): o.append(cyl((s*.62,y,.32),(s*.807,y,.32),.36,'negro',v=36))
o+=[box((.80,.05,.14),(0,1.885,.60),'negro',.01),box((1.62,.14,.17),(0,1.90,.40),'negro',.04),box((1.62,.14,.17),(0,-1.91,.42),'negro',.04),box((.42,.02,.11),(0,-1.93,.66),'gris',.005),box((1.3,.015,.02),(0,1.35,.845),'negro',0)]
join('gol_c',o,parent=G)
for i,(x,y) in enumerate(((.73,1.22),(-.73,1.22),(.73,-1.18),(-.73,-1.18))): neumatico(f'gol_rueda{i+1}',(x,y,.30),.30,.18,G)
# ---------- Kombi ----------
B=empty('kombi')
low=[(-2.12,.36),(2.02,.36),(2.14,.50),(2.16,.80),(2.10,1.12),(-2.14,1.12),(-2.18,.6)]
o=[prism(low,-.85,.85,'blanco',.07),
   prism([(2.09,1.10),(1.78,1.72),(-2.04,1.72),(-2.13,1.10)],-.83,.83,'vidrio',.03,top=(1.1,1.72,.09)),
   prism([(1.86,1.66),(1.70,1.86),(1.3,1.93),(-1.7,1.93),(-2.02,1.84),(-2.06,1.66)],-.78,.78,'blanco',.06,top=(1.66,1.93,.18))]
for s in (-1,1):
    for y,y2 in ((2.07,1.80),(1.05,1.02),(.05,.05),(-1.0,-.98),(-2.1,-2.02)): o.append(cyl((s*.835,y,1.1),(s*.765,y2,1.7),.05,'blanco',v=8))
    o+=[cyl((s*.58,2.10,.82),(s*.58,2.20,.82),.135,'luz',v=28),torus((s*.58,2.15,.82),.14,.018,'gris'),box((.16,.06,.09),(s*.6,2.13,1.03),'gris',.02),box((.13,.05,.28),(s*.72,-2.16,.82),'rojo',.03)]
    o[-3].rotation_euler=(math.pi/2,0,0)
    for y in (1.30,-1.12): o.append(cyl((s*.66,y,.36),(s*.857,y,.36),.39,'negro',v=36))
    o.append(box((.012,4.0,.03),(s*.857,-.02,1.08),'gris',.003))
o+=[cyl((0,2.02,1.12),(0,1.80,1.7),.03,'blanco',v=8),box((1.72,.12,.14),(0,2.17,.46),'gris',.04),box((1.72,.12,.14),(0,-2.18,.46),'gris',.04)]
join('kombi_c',o,parent=B)
for i,(x,y) in enumerate(((.76,1.30),(-.76,1.30),(.76,-1.12),(-.76,-1.12))): neumatico(f'kombi_rueda{i+1}',(x,y,.33),.33,.18,B)

bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=False,export_apply=True,export_yup=True,export_texcoords=False)
print('OK',out,sum(len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH'))
