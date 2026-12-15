"""SDF model writer.

Each Model becomes   <out>/models/<name>/{model.sdf, model.config, meshes/*.obj}
Each part becomes one <link> with the exact part name, a high-resolution OBJ
visual, a bounding-box collision and inertia integrated from the mesh.
"""
import math
import os
from xml.sax.saxutils import escape

import meshlib as ml

SDF_VERSION = "1.9"

# name: (rgb, metalness, roughness, density kg/m^3, opacity)
MATS = {
    "steel":        ((0.62, 0.63, 0.65), 1.0, 0.35, 7850, 1),
    "steel_dark":   ((0.25, 0.26, 0.28), 1.0, 0.45, 7850, 1),
    "chrome":       ((0.85, 0.86, 0.88), 1.0, 0.08, 7850, 1),
    "alu":          ((0.78, 0.79, 0.80), 1.0, 0.30, 2700, 1),
    "cast_iron":    ((0.30, 0.30, 0.31), 0.9, 0.70, 7200, 1),
    "brass":        ((0.80, 0.62, 0.30), 1.0, 0.30, 8500, 1),
    "copper":       ((0.80, 0.45, 0.28), 1.0, 0.30, 8960, 1),
    "rubber":       ((0.06, 0.06, 0.06), 0.0, 0.90, 1100, 1),
    "plastic_blk":  ((0.07, 0.07, 0.08), 0.0, 0.50, 1200, 1),
    "plastic_wht":  ((0.92, 0.92, 0.90), 0.0, 0.45, 1200, 1),
    "plastic_gry":  ((0.50, 0.51, 0.53), 0.0, 0.50, 1200, 1),
    "plastic_red":  ((0.80, 0.08, 0.06), 0.0, 0.40, 1200, 1),
    "plastic_blu":  ((0.08, 0.25, 0.75), 0.0, 0.40, 1200, 1),
    "plastic_yel":  ((0.95, 0.75, 0.05), 0.0, 0.40, 1200, 1),
    "plastic_grn":  ((0.10, 0.55, 0.20), 0.0, 0.40, 1200, 1),
    "plastic_org":  ((0.95, 0.45, 0.05), 0.0, 0.40, 1200, 1),
    "plastic_brn":  ((0.45, 0.25, 0.10), 0.0, 0.45, 1200, 1),
    "green_yellow": ((0.40, 0.70, 0.10), 0.0, 0.45, 1200, 1),
    "paint_red":    ((0.65, 0.04, 0.05), 0.3, 0.25, 7850, 1),
    "paint_blue":   ((0.10, 0.22, 0.55), 0.3, 0.30, 7850, 1),
    "paint_silver": ((0.70, 0.71, 0.73), 0.7, 0.25, 7850, 1),
    "paint_yellow": ((0.95, 0.72, 0.05), 0.2, 0.35, 7850, 1),
    "paint_grey":   ((0.40, 0.42, 0.44), 0.2, 0.45, 7850, 1),
    "paint_white":  ((0.93, 0.93, 0.92), 0.1, 0.35, 7850, 1),
    "paint_green":  ((0.12, 0.40, 0.20), 0.2, 0.40, 7850, 1),
    "glass":        ((0.60, 0.75, 0.80), 0.0, 0.05, 2500, 0.35),
    "glass_tint":   ((0.08, 0.11, 0.14), 0.0, 0.04, 2500, 0.55),
    "glass_frost":  ((0.95, 0.95, 0.95), 0.0, 0.30, 2500, 0.85),
    "lens_red":     ((0.85, 0.05, 0.05), 0.0, 0.10, 1200, 0.8),
    "lens_clear":   ((0.95, 0.95, 0.98), 0.0, 0.05, 1200, 0.5),
    "lcd":          ((0.20, 0.30, 0.25), 0.0, 0.15, 1200, 1),
    "pv_cell":      ((0.05, 0.08, 0.22), 0.3, 0.15, 2500, 1),
    "ceramic":      ((0.95, 0.95, 0.93), 0.0, 0.25, 2400, 1),
    "concrete":     ((0.62, 0.62, 0.60), 0.0, 0.90, 2400, 1),
    "epoxy_grey":   ((0.45, 0.50, 0.52), 0.0, 0.25, 1500, 1),
    "epoxy_green":  ((0.25, 0.45, 0.35), 0.0, 0.25, 1500, 1),
    "wall_paint":   ((0.90, 0.88, 0.82), 0.0, 0.85, 1500, 1),
    "brick":        ((0.65, 0.33, 0.25), 0.0, 0.90, 1900, 1),
    "roof_tile":    ((0.55, 0.20, 0.12), 0.0, 0.70, 1900, 1),
    "grass":        ((0.25, 0.55, 0.18), 0.0, 0.95, 1000, 1),
    "asphalt":      ((0.15, 0.15, 0.16), 0.0, 0.95, 2300, 1),
    "wood":         ((0.55, 0.38, 0.22), 0.0, 0.70, 700, 1),
    "wood_dark":    ((0.35, 0.22, 0.12), 0.0, 0.65, 700, 1),
    "fabric":       ((0.30, 0.32, 0.38), 0.0, 0.95, 400, 1),
    "fabric_bed":   ((0.85, 0.85, 0.92), 0.0, 0.95, 300, 1),
    "leather":      ((0.10, 0.09, 0.09), 0.0, 0.60, 900, 1),
    "foliage":      ((0.18, 0.42, 0.14), 0.0, 0.90, 400, 1),
    "bark":         ((0.35, 0.25, 0.16), 0.0, 0.90, 700, 1),
    "oil_amber":    ((0.75, 0.50, 0.08), 0.0, 0.10, 900, 0.7),
    "soot":         ((0.05, 0.04, 0.04), 0.0, 1.00, 2000, 1),
    "filter_mesh":  ((0.85, 0.85, 0.85), 0.0, 0.80, 300, 0.9),
    "filter_dirty": ((0.45, 0.40, 0.32), 0.0, 0.95, 300, 0.95),
    "foam_blk":     ((0.12, 0.12, 0.12), 0.0, 0.95, 50, 1),
    "led_red":      ((1.00, 0.10, 0.05), 0.0, 0.20, 1200, 1),
    "led_amber":    ((1.00, 0.60, 0.00), 0.0, 0.20, 1200, 1),
    "led_green":    ((0.10, 0.90, 0.20), 0.0, 0.20, 1200, 1),
    "led_white":    ((1.00, 1.00, 0.95), 0.0, 0.20, 1200, 1),
    "led_blue":     ((0.20, 0.50, 1.00), 0.0, 0.20, 1200, 1),
    "paper_label":  ((0.95, 0.90, 0.20), 0.0, 0.80, 800, 1),
    "bristle":      ((0.85, 0.80, 0.60), 0.0, 0.90, 300, 1),
}
EMISSIVE = {"led_red", "led_amber", "led_green", "led_white", "led_blue", "lcd"}


def _f(x):
    s = f"{x:.6g}"
    return "0" if s in ("-0", "0") else s


class Part:
    def __init__(self, name, mesh, mat, pivot, joint, parent, density, mass, extra):
        self.name, self.mesh, self.mat, self.extra = name, mesh, mat, extra
        self.pivot, self.joint, self.parent = pivot, joint, parent
        self.density, self.mass = density, mass


class Model:
    def __init__(self, name, description, static=False):
        self.name = name
        self.description = description
        self.static = static
        self.parts = []

    def part(self, name, mesh, mat, pivot=(0.0, 0.0, 0.0), joint=None, parent=None,
             density=None, mass=None, extra=()):
        """mesh is authored in MODEL coordinates. ``pivot`` is the link origin
        (rotation point) in model coordinates.

        joint: None -> fixed to the root link
               ("revolute", axis, lower_deg, upper_deg)
               ("continuous", axis)
               ("prismatic", axis, lower_m, upper_m)
        """
        if any(p.name == name for p in self.parts):
            raise ValueError(f"{self.name}: duplicate part {name}")
        if isinstance(mat, str) and mat not in MATS:
            raise KeyError(mat)
        mesh.weld(1e-8)
        for em, emat in extra:
            if emat not in MATS:
                raise KeyError(emat)
            em.weld(1e-8)
        self.parts.append(Part(name, mesh, mat, pivot, joint, parent, density, mass, list(extra)))
        return self

    # ------------------------------------------------------------------
    def write(self, root):
        mdir = os.path.join(root, "models", self.name)
        os.makedirs(os.path.join(mdir, "meshes"), exist_ok=True)
        links, joints, stats = [], [], []
        root_link = self.parts[0].name
        for p in self.parts:
            px, py, pz = p.pivot
            local = p.mesh.copy().t(-px, -py, -pz)
            ml.write_obj(local, os.path.join(mdir, "meshes", f"{p.name}.obj"), p.name)
            visuals = [(p.name, p.mat)]
            whole = local.copy()
            seen = {}
            for em, emat in p.extra:
                el = em.copy().t(-px, -py, -pz)
                seen[emat] = seen.get(emat, 0) + 1
                vname = f"{p.name}__{emat}" + (str(seen[emat]) if seen[emat] > 1 else "")
                ml.write_obj(el, os.path.join(mdir, "meshes", f"{vname}.obj"), vname)
                visuals.append((vname, emat))
                whole.add(el)
            stats.append((p.name, len(whole.v), len(whole.f)))
            links.append(self._link(p, whole, visuals))
            if p is self.parts[0]:
                continue
            joints.append(self._joint(p, root_link))
        sdf = [
            '<?xml version="1.0"?>',
            f'<!-- {escape(self.description)} -->',
            f'<!-- Generated by generator/build.py. Units: metres, kg. Z-up, X-forward. -->',
            f'<sdf version="{SDF_VERSION}">',
            f'  <model name="{self.name}">',
            f'    <static>{"true" if self.static else "false"}</static>',
            *links, *joints,
            '  </model>',
            '</sdf>', '']
        with open(os.path.join(mdir, "model.sdf"), "w") as fh:
            fh.write("\n".join(sdf))
        with open(os.path.join(mdir, "model.config"), "w") as fh:
            fh.write(
                '<?xml version="1.0"?>\n<model>\n'
                f'  <name>{self.name}</name>\n  <version>1.0</version>\n'
                f'  <sdf version="{SDF_VERSION}">model.sdf</sdf>\n'
                '  <author><name>generated</name><email>none@example.com</email></author>\n'
                f'  <description>{escape(self.description)}</description>\n</model>\n')
        return stats

    def _link(self, p, local, visuals):
        dens = MATS[p.mat][3]
        lo, hi = local.bbox()
        size = [max(hi[k] - lo[k], 1e-4) for k in range(3)]
        ctr = [(hi[k] + lo[k]) / 2 for k in range(3)]
        mp = ml.mass_props(local)
        density = p.density or dens
        if mp and mp[0] > 0:
            vol, com, I = mp
            mass = p.mass or vol * density
            scale = mass / vol
            I = {k: v * scale for k, v in I.items()}
        else:  # open / degenerate mesh -> box approximation
            com = ctr
            mass = p.mass or size[0] * size[1] * size[2] * density * 0.5
            I = {"ixx": mass * (size[1] ** 2 + size[2] ** 2) / 12, "iyy": mass * (size[0] ** 2 + size[2] ** 2) / 12,
                 "izz": mass * (size[0] ** 2 + size[1] ** 2) / 12, "ixy": 0, "ixz": 0, "iyz": 0}
        mass = max(mass, 1e-4)
        # keep the tensor physically valid for the solver
        floor = mass * 1e-8
        for k in ("ixx", "iyy", "izz"):
            I[k] = max(I[k], floor)
        vis = "".join(self._visual(vn, vm) for vn, vm in visuals)
        return f"""    <link name="{p.name}">
      <pose>{_f(p.pivot[0])} {_f(p.pivot[1])} {_f(p.pivot[2])} 0 0 0</pose>
      <inertial>
        <pose>{_f(com[0])} {_f(com[1])} {_f(com[2])} 0 0 0</pose>
        <mass>{_f(mass)}</mass>
        <inertia>
          <ixx>{_f(I['ixx'])}</ixx><ixy>{_f(I['ixy'])}</ixy><ixz>{_f(I['ixz'])}</ixz>
          <iyy>{_f(I['iyy'])}</iyy><iyz>{_f(I['iyz'])}</iyz><izz>{_f(I['izz'])}</izz>
        </inertia>
      </inertial>
{vis}      <collision name="{p.name}_collision">
        <pose>{_f(ctr[0])} {_f(ctr[1])} {_f(ctr[2])} 0 0 0</pose>
        <geometry><box><size>{_f(size[0])} {_f(size[1])} {_f(size[2])}</size></box></geometry>
      </collision>
    </link>"""

    def _visual(self, vname, mat):
        rgb, metal, rough, _d, alpha = MATS[mat]
        uri = f"model://{self.name}/meshes/{vname}.obj"
        col = " ".join(_f(c) for c in rgb)
        amb = " ".join(_f(c * 0.4) for c in rgb)
        emis = f"{col} 1" if mat in EMISSIVE else "0 0 0 1"
        spec = _f(0.2 + 0.6 * metal)
        tr = "" if alpha >= 1 else f"\n        <transparency>{_f(1 - alpha)}</transparency>"
        return f"""      <visual name="{vname}_visual">
        <geometry><mesh><uri>{uri}</uri></mesh></geometry>
        <material>
          <ambient>{amb} 1</ambient>
          <diffuse>{col} {_f(alpha)}</diffuse>
          <specular>{spec} {spec} {spec} 1</specular>
          <emissive>{emis}</emissive>
          <pbr><metal><metalness>{_f(metal)}</metalness><roughness>{_f(rough)}</roughness></metal></pbr>
        </material>{tr}
      </visual>
"""

    def _joint(self, p, root_link):
        parent = p.parent or root_link
        j = p.joint
        if j is None:
            return f"""    <joint name="{p.name}_joint" type="fixed">
      <parent>{parent}</parent><child>{p.name}</child>
    </joint>"""
        jtype, axis = j[0], j[1]
        ax = " ".join(_f(a) for a in axis)
        limit = ""
        if jtype == "revolute":
            limit = (f"<limit><lower>{_f(math.radians(j[2]))}</lower><upper>{_f(math.radians(j[3]))}</upper>"
                     f"<effort>100</effort><velocity>2</velocity></limit>")
        elif jtype == "prismatic":
            limit = (f"<limit><lower>{_f(j[2])}</lower><upper>{_f(j[3])}</upper>"
                     f"<effort>1000</effort><velocity>0.5</velocity></limit>")
        dyn = "<dynamics><damping>0.5</damping><friction>0.2</friction></dynamics>"
        return f"""    <joint name="{p.name}_joint" type="{jtype}">
      <parent>{parent}</parent><child>{p.name}</child>
      <axis><xyz>{ax}</xyz>{limit}{dyn}</axis>
    </joint>"""
