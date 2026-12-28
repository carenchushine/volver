# Modela la nadadora articulada (cada pieza gira desde su articulación). Uso: Blender -b --python nadadora.py -- salida.glb
import bpy, bmesh, sys
from mathutils import Matrix, Vector
out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def material(nombre, color, brillo=.55):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = brillo
    return m
PIEL, MALLA = material('piel', (.55, .25, .14)), material('malla', (.45, .015, .08), .4)
GORRO, VIDRIO, ALETA = material('gorro', (.8, .72, .6), .3), material('vidrio', (.01, .05, .07), .1), material('aleta', (.01, .22, .25), .35)

def pieza(nombre, padre=None, en=(0, 0, 0)):
    o = bpy.data.objects.new(nombre, bpy.data.meshes.new(nombre)); bpy.context.collection.objects.link(o)
    o.parent = padre; o.location = en; return o

def agregar(o, mat, crear):
    # suma una forma a la pieza, con su material
    if mat.name not in [m.name for m in o.data.materials]: o.data.materials.append(mat)
    i = [m.name for m in o.data.materials].index(mat.name)
    bm = bmesh.new(); bm.from_mesh(o.data); antes = set(bm.faces)
    crear(bm)
    for f in bm.faces:
        if f not in antes: f.material_index = i; f.smooth = True
    bm.to_mesh(o.data); bm.free()

def bola(o, mat, centro, radios):
    agregar(o, mat, lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1, matrix=Matrix.Translation(centro) @ Matrix.Diagonal((*radios, 1))))

def tubo(o, mat, arriba, abajo, r1, r2, achatado=1.0):
    # cápsula desde "arriba" hasta "abajo"
    a, b = Vector(arriba), Vector(abajo); d = a - b
    giro = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
    m = Matrix.Translation((a + b) / 2) @ giro @ Matrix.Diagonal((1, achatado, 1, 1))
    agregar(o, mat, lambda bm: bmesh.ops.create_cone(bm, cap_ends=False, segments=20, radius1=r2, radius2=r1, depth=d.length, matrix=m))
    bola(o, mat, a, (r1, r1 * achatado, r1)); bola(o, mat, b, (r2, r2 * achatado, r2))

# de pie, mirando hacia -Y; el origen es la cadera
cadera = pieza('cadera'); bola(cadera, MALLA, (0, 0, -.01), (.145, .105, .12))
torso = pieza('torso', cadera)
tubo(torso, MALLA, (0, 0, .2), (0, 0, .02), .125, .13, .72); tubo(torso, MALLA, (0, -.005, .38), (0, 0, .2), .165, .125, .7)
tubo(torso, PIEL, (-.15, 0, .46), (.15, 0, .46), .07, .07); tubo(torso, MALLA, (-.09, -.005, .4), (.09, -.005, .4), .1, .1, .8)
cabeza = pieza('cabeza', torso, (0, 0, .5))
tubo(cabeza, PIEL, (0, 0, .1), (0, 0, -.03), .052, .06); bola(cabeza, PIEL, (0, -.005, .18), (.105, .115, .128))
bola(cabeza, GORRO, (0, .018, .212), (.114, .122, .112))
for x in (-.042, .042): bola(cabeza, VIDRIO, (x, -.11, .185), (.032, .018, .022))
tubo(cabeza, VIDRIO, (-.1, -.06, .185), (.1, -.06, .185), .006, .006)
bola(cabeza, PIEL, (0, -.118, .15), (.014, .018, .022))
for lado, s in (('I', 1), ('D', -1)):
    brazo = pieza('brazo' + lado, torso, (.21 * s, 0, .45))
    tubo(brazo, PIEL, (0, 0, 0), (0, 0, -.29), .062, .044)
    ante = pieza('antebrazo' + lado, brazo, (0, 0, -.29))
    tubo(ante, PIEL, (0, 0, 0), (0, 0, -.26), .045, .028); bola(ante, PIEL, (0, 0, -.33), (.022, .045, .075))
    pierna = pieza('pierna' + lado, cadera, (.082 * s, 0, -.05))
    tubo(pierna, PIEL, (0, 0, -.02), (0, 0, -.42), .082, .052); tubo(pierna, MALLA, (0, 0, 0), (0, 0, -.06), .086, .08)
    canilla = pieza('canilla' + lado, pierna, (0, 0, -.42))
    tubo(canilla, PIEL, (0, 0, 0), (0, 0, -.4), .055, .032)
    tubo(canilla, ALETA, (0, 0, -.4), (0, -.02, -.5), .045, .055, .6); tubo(canilla, ALETA, (0, -.02, -.5), (0, -.05, -.78), .06, .105, .18)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True)
