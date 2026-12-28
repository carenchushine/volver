# Modela la nadadora articulada: cuerpo de una pieza por tramo (perfiles suaves), pelo suelto, malla y aletas.
# Cada pieza gira desde su articulación. Uso: Blender -b --python nadadora.py -- salida.glb
import bpy, bmesh, sys, math
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(nombre, color, rugoso=.5, metal=0.0):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rugoso; b.inputs['Metallic'].default_value = metal
    return m
PIEL = material('piel', (.62, .31, .19), .55)
MALLA = material('malla', (.012, .16, .19), .32, .1)
VIVO = material('vivo', (.85, .36, .16), .35, .2)
PELO = material('pelo', (.055, .017, .008), .38)
LABIO = material('labio', (.42, .09, .08), .4)
OSCURO = material('oscuro', (.03, .012, .008), .5)
ALETA = material('aleta', (.012, .24, .27), .25, .25)

def objeto(nombre, padre, en, bm, mats):
    me = bpy.data.meshes.new(nombre); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o); o.parent = padre; o.location = en
    for p in me.polygons: p.use_smooth = True
    s = o.modifiers.new('suave', 'SUBSURF'); s.levels = s.render_levels = 1
    return o

N = 28
def loft(bm, anillos, mat=0, pintar=None, tapas=True):
    # anillos: (z, rx, ry, cx, cy); se unen con caras y se cierran redondeados
    anillos = list(anillos)
    if tapas:
        z, rx, ry, cx, cy = anillos[0]; dz = 1 if anillos[1][0] < z else -1
        anillos = [(z + dz * min(rx, ry) * .55, rx * .25, ry * .25, cx, cy), (z + dz * min(rx, ry) * .35, rx * .72, ry * .72, cx, cy)] + anillos
        z, rx, ry, cx, cy = anillos[-1]
        anillos += [(z - dz * min(rx, ry) * .35, rx * .72, ry * .72, cx, cy), (z - dz * min(rx, ry) * .55, rx * .25, ry * .25, cx, cy)]
    filas = []
    for z, rx, ry, cx, cy in anillos:
        filas.append([bm.verts.new((cx + math.cos(a) * rx, cy + math.sin(a) * ry, z)) for a in (i / N * math.tau for i in range(N))])
    caras = []
    for f, (a, b) in enumerate(zip(filas, filas[1:])):
        for i in range(N):
            c = bm.faces.new((a[i], a[(i + 1) % N], b[(i + 1) % N], b[i]))
            z = (anillos[f][0] + anillos[f + 1][0]) / 2; ang = (i + .5) / N * math.tau
            c.material_index = pintar(z, ang) if pintar else mat; caras.append(c)
    for extremo in (filas[0], filas[-1]):
        c = bm.faces.new(extremo); c.material_index = pintar(extremo[0].co.z, 0) if pintar else mat
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

def bola(bm, centro, radios, mat=0, seg=24):
    r = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 2, radius=1)
    for v in r['verts']:
        v.co = Vector((v.co.x * radios[0], v.co.y * radios[1], v.co.z * radios[2])) + Vector(centro)
    for f in bm.faces:
        if all(v in r['verts'] for v in f.verts): f.material_index = mat

# De pie, mirando hacia -Y; el origen es la cadera. Lados: ang=0 es +X, ang=270° es el frente (-Y)
def vivos(z, ang):   # malla con dos vivos de color a los costados
    lado = min(abs(math.cos(ang) - 1), abs(math.cos(ang) + 1))
    return 1 if lado < .035 else 0

bm = bmesh.new()
loft(bm, [(.07, .116, .082, 0, .004), (.03, .132, .094, 0, .008), (-.02, .142, .1, 0, .012), (-.065, .128, .092, 0, .01), (-.105, .07, .06, 0, .006)], pintar=vivos)
cadera = objeto('cadera', None, (0, 0, 0), bm, [MALLA, VIVO])

bm = bmesh.new()
def pecho(z, ang):
    frente = -math.sin(ang)
    if z > .405 + (.015 if frente > .2 else -.07 if frente < -.4 else 0): return 2
    return vivos(z, ang)
loft(bm, [(.5, .075, .05, 0, .008), (.475, .15, .068, 0, .006), (.43, .158, .082, 0, 0), (.375, .134, .09, 0, -.006), (.31, .116, .082, 0, -.004), (.23, .097, .07, 0, .002), (.14, .096, .07, 0, .006), (.07, .113, .08, 0, .006), (.02, .128, .092, 0, .008)], pintar=pecho)
for x in (-.058, .058): bola(bm, (x, -.062, .35), (.05, .042, .05), 0)
torso = objeto('torso', cadera, (0, 0, 0), bm, [MALLA, VIVO, PIEL])

bm = bmesh.new()
loft(bm, [(.11, .04, .04, 0, .004), (.05, .037, .037, 0, .006), (-.02, .048, .046, 0, .006)])
loft(bm, [(.285, .055, .06, 0, .01), (.26, .082, .09, 0, .006), (.22, .091, .098, 0, .002), (.17, .086, .09, 0, -.002), (.13, .07, .078, 0, -.01), (.095, .046, .055, 0, -.024), (.078, .02, .03, 0, -.036)])
bola(bm, (0, -.096, .158), (.011, .016, .02), 0, 12)                  # nariz
bola(bm, (0, -.089, .121), (.026, .012, .008), 1, 14)                 # labios
for x in (-.033, .033):
    bola(bm, (x, -.089, .185), (.018, .007, .0042), 2, 12)            # ojos entornados
    bola(bm, (x, -.091, .209), (.024, .006, .0035), 2, 12)            # cejas
    bola(bm, (x * 2.75, .004, .17), (.012, .02, .03), 0, 10)          # orejas
# pelo: casco que cubre arriba y atrás, con flequillo de lado
def casco(centro, radios, corte):
    r = bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=20, radius=1)
    vs = set(r['verts'])
    for v in r['verts']:
        v.co = Vector((v.co.x * radios[0], v.co.y * radios[1], v.co.z * radios[2])) + Vector(centro)
    for f in bm.faces:
        if all(v in vs for v in f.verts): f.material_index = 3
    fuera = [f for f in bm.faces if all(v in vs for v in f.verts) and corte(f.calc_center_median())]
    bmesh.ops.delete(bm, geom=fuera, context='FACES')
casco((0, .012, .196), (.101, .11, .106), lambda c: c.y < -.035 and c.z < .236 + c.x * .22)
casco((0, .03, .16), (.093, .086, .1), lambda c: c.y < .02)
cabeza = objeto('cabeza', torso, (0, 0, .5), bm, [PIEL, LABIO, OSCURO, PELO])

# mechones sueltos, en tres tramos cada uno, para que ondeen en el agua
for k, (x, y, z, ancho) in enumerate([(-.052, .05, .2, .05), (0, .075, .205, .074), (.052, .05, .2, .05), (-.028, .07, .165, .06), (.028, .07, .165, .06), (-.062, .02, .18, .034), (.062, .02, .18, .034), (-.016, .082, .19, .046), (.016, .082, .19, .046)]):
    padre, en = cabeza, (x, y, z)
    for t in range(4):
        a, b = ancho * (1 - t * .14), ancho * (1 - (t + 1) * .14)
        bm = bmesh.new()
        loft(bm, [(.035, a * .8, a * .3, 0, 0), (-.04, a, a * .34, 0, .006), (-.11, (a + b) / 2, b * .3, 0, .008), (-.16, b * (.3 if t == 3 else .85), b * .2, 0, .004)], tapas=(t == 3))
        padre = objeto(f'pelo{k}_{t}', padre, en, bm, [PELO]); en = (0, 0, -.125)

for lado, s in (('I', 1), ('D', -1)):
    bm = bmesh.new()
    loft(bm, [(.012, .046, .046, 0, 0), (-.04, .044, .042, 0, 0), (-.12, .034, .033, 0, 0), (-.21, .029, .029, 0, 0), (-.285, .027, .027, 0, 0)])
    bola(bm, (0, 0, -.002), (.047, .047, .047), 0, 14)
    brazo = objeto('brazo' + lado, torso, (.172 * s, 0, .442), bm, [PIEL])
    bm = bmesh.new()
    loft(bm, [(.01, .027, .027, 0, 0), (-.06, .031, .029, 0, 0), (-.15, .023, .02, 0, 0), (-.25, .017, .013, 0, 0)])
    loft(bm, [(-.245, .019, .011, 0, 0), (-.29, .033, .013, 0, 0), (-.335, .031, .01, 0, 0), (-.385, .02, .006, 0, 0), (-.405, .01, .004, 0, 0)])
    loft(bm, [(-.265, .01, .008, -.028 * s, -.004), (-.31, .009, .007, -.045 * s, -.012), (-.34, .006, .005, -.052 * s, -.016)])
    bola(bm, (0, 0, 0), (.029, .029, .032), 0, 12)
    ante = objeto('antebrazo' + lado, brazo, (0, 0, -.285), bm, [PIEL])
    bm = bmesh.new()
    loft(bm, [(.03, .07, .072, 0, .004), (-.06, .068, .07, 0, .004), (-.16, .056, .058, 0, .002), (-.28, .042, .044, 0, 0), (-.37, .037, .04, 0, 0), (-.43, .036, .039, 0, 0)])
    pierna = objeto('pierna' + lado, cadera, (.068 * s, .004, -.045), bm, [PIEL])
    bm = bmesh.new()
    loft(bm, [(.015, .036, .038, 0, 0), (-.07, .042, .046, 0, .008), (-.17, .036, .04, 0, .006), (-.3, .023, .024, 0, 0), (-.38, .022, .023, 0, 0), (-.41, .026, .03, 0, -.004)], mat=0)
    loft(bm, [(-.385, .03, .034, 0, -.008), (-.45, .037, .026, 0, -.02), (-.53, .047, .017, 0, -.028)], mat=1)
    loft(bm, [(-.52, .045, .015, 0, -.028), (-.64, .072, .009, 0, -.042), (-.76, .1, .006, 0, -.06), (-.86, .115, .004, 0, -.078), (-.9, .09, .003, 0, -.087)], mat=1, tapas=False)
    objeto('canilla' + lado, pierna, (0, 0, -.42), bm, [PIEL, ALETA])

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True)
