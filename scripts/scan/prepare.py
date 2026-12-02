"""Prepare the owner's final bust. Built with Blender 4.5.9 LTS.

blender -b -P scripts/scan/prepare.py -- materials/scan/head-final-grey.glb materials/scan
All coordinates after import are in the site's Y-up, front-facing -Z space.
"""
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree


# Landmarks measured on the frontal orthographic view of the final GLB (metres).
MIDLINE, EYES, CHIN, NECK_AXIS_Z = .063, .848, .727, .073
CHEST = .607
TARGET_TRIANGLES = 160_000
# Pairs are in reading order (left/right as seen in the owner's frontal render).
LANDMARKS = [
    ("left-temple", -.012, .863), ("left-cheek", -.001, .824),
    ("left-collar", .001, .663), ("right-temple", .138, .863),
    ("right-cheek", .127, .824), ("right-collar", .127, .663),
]
KEY = Vector((.46, .60, -.77)).normalized()


def prepare(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    obj, = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    mesh = obj.data
    # Blender imports glTF (x,y,z) as (x,-z,y). Undo that basis change
    # and rotate 180 degrees about Y. Both transforms preserve handedness.
    stage = Matrix(((-1, 0, 0, MIDLINE), (0, 0, 1, -EYES),
                    (0, 1, 0, NECK_AXIS_Z), (0, 0, 0, 1)))
    mesh.transform(stage @ obj.matrix_world)
    obj.matrix_world = Matrix.Identity(4)
    unit = max(v.co.y for v in mesh.vertices) + EYES - CHIN
    mesh.transform(Matrix.Scale(1 / unit, 4))
    cut = (CHEST - EYES) / unit
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
                           plane_co=(0, cut, 0), plane_no=(0, 1, 0), clear_inner=True)
    bm.to_mesh(mesh)
    bm.free()
    # Collapse's boundary quadrics protect the open rim of the chest cut.
    modifier = obj.modifiers.new("Print resolution", 'DECIMATE')
    modifier.decimate_type = 'COLLAPSE'
    modifier.ratio = TARGET_TRIANGLES / len(mesh.polygons)
    modifier.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    mesh = obj.data
    mesh.calc_loop_triangles()
    assert 120_000 <= len(mesh.loop_triangles) <= 180_000
    return mesh, unit


def bake(tree, vertices, normals):
    """Cosine-weighted hemisphere visibility at head and crease scales."""
    rays = []
    for i in range(32):
        r = math.sqrt((i + .5) / 32)
        phi = i * math.pi * (3 - math.sqrt(5))
        rays.append(Vector((r * math.cos(phi), r * math.sin(phi), math.sqrt(1-r*r))))
    colors = np.ones((len(vertices), 4), dtype=np.float32)
    for i, (p, n) in enumerate(zip(vertices, normals)):
        origin = p + .00035 * n
        basis = n.to_track_quat('Z', 'Y')
        occlusion = cavity = 0.
        for ray in rays:
            distance = tree.ray_cast(origin, basis @ ray, .42)[3]
            if distance is not None:
                occlusion += 1 - distance / .42
                cavity += max(0, 1 - distance / .035)
        colors[i, :2] = (1 - occlusion / len(rays), 1 - cavity / len(rays))
    return colors


def write_ply(path, positions, normals, colors, faces):
    attributes = [('geometry', '<f4', 6), ('rgb', 'u1', 3)]
    points = np.empty(len(positions), dtype=attributes)
    points['geometry'] = np.c_[positions, normals]
    points['rgb'] = np.rint(colors[:, :3] * 255)
    triangles = np.empty(len(faces), dtype=[('count', 'u1'), ('indices', '<u4', 3)])
    triangles['count'], triangles['indices'] = 3, faces
    with path.open('wb') as output:
        header = ['ply', 'format binary_little_endian 1.0', f'element vertex {len(points)}']
        header += ['property float ' + k for k in ('x', 'y', 'z', 'nx', 'ny', 'nz')]
        header += ['property uchar ' + k for k in ('red', 'green', 'blue')]
        header += [f'element face {len(faces)}', 'property list uchar uint vertex_indices', 'end_header']
        output.write(('\n'.join(header) + '\n').encode('ascii'))
        points.tofile(output)
        triangles.tofile(output)


def render_tone(path, tree, positions, normals, colors, faces, framing):
    """Orthographic check and poster input, with interpolated baked light."""
    width, height = 540, 700
    rgba = np.zeros((height, width, 4), dtype=np.float32)
    for row in range(height):
        y = framing['centerY'] + ((row + .5) / height - .5) * framing['height']
        for col in range(width):
            x = (.5 * width - col - .5) * framing['height'] / height
            hit, _, face, _ = tree.ray_cast(Vector((x, y, -4)), Vector((0, 0, 1)))
            if hit is None:
                continue
            indices = faces[face]
            a, b, c = positions[indices]
            ab, ac, ap = b-a, c-a, np.asarray(hit)-a
            bb, bc, cc = ab @ ab, ab @ ac, ac @ ac
            det = max(bb*cc-bc*bc, 1e-24)
            u, v = ((ap@ab)*cc-(ap@ac)*bc)/det, ((ap@ac)*bb-(ap@ab)*bc)/det
            weights = np.array([1-u-v, u, v])
            normal = Vector(weights @ normals[indices]).normalized()
            ao, cavity = (weights @ colors[indices])[:2]
            shadow = tree.ray_cast(hit + .003 * normal, KEY)[0] is not None
            diffuse = max(0, normal.dot(KEY)) * (.38 if shadow else 1.)
            tone = (.12 + .84 * diffuse) * (.4 + .6 * ao) * (.6 + .4 * cavity)
            rgba[row, col] = (.262 + .586 * tone,) * 3 + (1.,)
    image = bpy.data.images.new('Frontal light', width, height, alpha=True)
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(rgba.ravel())
    image.filepath_raw, image.file_format = str(path), 'PNG'
    image.save()


def main():
    source, out = (Path(arg).resolve() for arg in sys.argv[sys.argv.index('--') + 1:])
    out.mkdir(parents=True, exist_ok=True)
    mesh, unit = prepare(source.resolve())
    vertices = [v.co.copy() for v in mesh.vertices]
    normals = [v.normal.copy() for v in mesh.vertices]
    faces = np.array([tuple(t.vertices) for t in mesh.loop_triangles])
    tree = BVHTree.FromPolygons(vertices, faces.tolist(), all_triangles=True)
    colors = bake(tree, vertices, normals)
    attr = mesh.color_attributes.new(name='AO and cavity', type='FLOAT_COLOR', domain='POINT')
    attr.data.foreach_set('color', colors.ravel())
    anchors = {}
    for name, x, y in LANDMARKS:
        hit, _, face, _ = tree.ray_cast(Vector(((MIDLINE-x)/unit, (y-EYES)/unit, -4)), Vector((0, 0, 1)))
        i = min(faces[face], key=lambda i: (vertices[i]-hit).length_squared)
        anchors[name] = {'p': list(vertices[i]), 'n': list(normals[i])}
    positions, normals = np.array(vertices), np.array(normals)
    framing = {'centerY': float((positions[:, 1].max()+positions[:, 1].min())/2),
               'height': .465 / unit}
    (out/'anchors.json').write_text(json.dumps({'anchors': anchors, 'framing': framing}, indent=2))
    write_ply(out/'head-clean.ply', positions, normals, colors, faces)
    render_tone(out/'head-light.png', tree, positions, normals, colors, faces, framing)
    print(f'Prepared {len(vertices)} vertices, {len(faces)} triangles; head unit {unit:.6f} m')


if __name__ == '__main__':
    main()
