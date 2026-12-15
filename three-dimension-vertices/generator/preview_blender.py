"""Render a preview PNG of SDF models (QA only).

blender -b -P generator/preview_blender.py -- <output_dir> <png_dir> [model ...]
"""
import math
import os
import sys
import xml.etree.ElementTree as ET

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
out_dir, png_dir, names = argv[0], argv[1], argv[2:]
os.makedirs(png_dir, exist_ok=True)
models_dir = os.path.join(out_dir, "models")
names = names or sorted(os.listdir(models_dir))


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat_for(vis):
    m = vis.find("material")
    d = [float(x) for x in m.find("diffuse").text.split()]
    e = [float(x) for x in m.find("emissive").text.split()]
    metal = float(m.find("pbr/metal/metalness").text)
    rough = float(m.find("pbr/metal/roughness").text)
    mat = bpy.data.materials.new("m")
    mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*d[:3], 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if d[3] < 1:
        b.inputs["Alpha"].default_value = d[3]
    if sum(e[:3]) > 0:
        b.inputs["Emission Color"].default_value = (*e[:3], 1)
        b.inputs["Emission Strength"].default_value = 2.0
    return mat


def render(name):
    clear()
    sdf = os.path.join(models_dir, name, "model.sdf")
    root = ET.parse(sdf).getroot()
    objs = []
    for link in root.iter("link"):
        pose = [float(x) for x in link.find("pose").text.split()]
        for vis in link.findall("visual"):
            uri = vis.find("geometry/mesh/uri").text
            path = os.path.join(models_dir, name, uri.split(f"model://{name}/")[1])
            bpy.ops.wm.obj_import(filepath=path, forward_axis="Y", up_axis="Z")
            o = bpy.context.selected_objects[0]
            o.location = pose[:3]
            for spec in filter(None, os.environ.get("PREVIEW_JOINTS", "").split(",")):
                ln, ax, deg = spec.split(":")
                if ln == link.get("name"):
                    o.rotation_euler["xyz".index(ax)] = math.radians(float(deg))
            o.data.materials.clear()
            o.data.materials.append(mat_for(vis))
            objs.append(o)
    bpy.context.view_layer.update()
    lo = Vector((1e9,) * 3)
    hi = Vector((-1e9,) * 3)
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    ctr = (lo + hi) / 2
    size = max((hi - lo).length, 1e-3)
    scn = bpy.context.scene
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scn.collection.objects.link(cam)
    view = os.environ.get("PREVIEW_VIEW", "-1,-1.25,0.8")
    d = Vector(tuple(float(c) for c in view.split(","))).normalized()
    cam.location = ctr + d * size * 1.25
    cam.rotation_euler = (ctr - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = 40
    cam.data.clip_end = size * 20
    cam.data.clip_start = size * 0.01
    scn.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(40), math.radians(10), math.radians(-30))
    scn.collection.objects.link(sun)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.75, 0.78, 0.82, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
    scn.world = world
    scn.render.engine = "BLENDER_EEVEE"
    scn.render.resolution_x = int(os.environ.get("PREVIEW_W", 400))
    scn.render.resolution_y = int(os.environ.get("PREVIEW_H", 300))
    scn.render.filepath = os.path.join(png_dir, f"{name}{os.environ.get('PREVIEW_SUFFIX', '')}.png")
    bpy.ops.render.render(write_still=True)


for n in names:
    try:
        render(n)
        print("rendered", n)
    except Exception as ex:  # keep going on one bad model
        print("FAILED", n, ex)
