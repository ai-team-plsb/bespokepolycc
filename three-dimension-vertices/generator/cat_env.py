"""Latar / environments (#1-#7). Static models, origin at floor centre."""
import math
import random

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box
from common import cable, screw_head
from registry import model
import cat_vehicle as cv

TAU = math.tau


def floor_tiles(w, d, t=0.05, tile=0.5, joint=0.004):
    """Floor slab with tile/score joints as shallow grooves (dense grid)."""
    nx, ny = int(w / tile), int(d / tile)
    f = rbox(w, d, t, 0.0, 1).t(0, 0, -t / 2)
    lines = ml.Mesh()
    for i in range(1, nx):
        lines.add(box(joint, d, 0.001).t(-w / 2 + i * tile, 0, 0.0005))
    for j in range(1, ny):
        lines.add(box(w, joint, 0.001).t(0, -d / 2 + j * tile, 0.0005))
    return f, lines


def wall_with_openings(length, height, thick, openings, axis="x"):
    """Wall along X (centred), openings = [(x_centre, width, z_bottom, z_top)].
    Built from rectangular pieces so openings are real holes."""
    xs = sorted({-length / 2, length / 2, *[o[0] - o[1] / 2 for o in openings], *[o[0] + o[1] / 2 for o in openings]})
    w = ml.Mesh()
    for x0, x1 in zip(xs, xs[1:]):
        xm = (x0 + x1) / 2
        hole = next((o for o in openings if o[0] - o[1] / 2 <= xm <= o[0] + o[1] / 2), None)
        if hole is None:
            w.add(box(x1 - x0, thick, height).t(xm, 0, height / 2))
        else:
            if hole[2] > 0:
                w.add(box(x1 - x0, thick, hole[2]).t(xm, 0, hole[2] / 2))
            if hole[3] < height:
                w.add(box(x1 - x0, thick, height - hole[3]).t(xm, 0, (height + hole[3]) / 2))
    return w


def shelving(w, d, h, levels, post=0.05):
    s = ml.Mesh()
    for x in (-w / 2 + post / 2, w / 2 - post / 2):
        for y in (-d / 2 + post / 2, d / 2 - post / 2):
            p = rbox(post, post, h, 0.003, 1).t(x, y, h / 2)
            # perforations as dimples
            for k in range(int(h / 0.05)):
                p.add(box(0.012, 0.002, 0.025).t(x, y - post / 2 - 0.0005 if y < 0 else y + post / 2 + 0.0005, 0.04 + k * 0.05))
            s.add(p)
    for k in range(levels):
        z = 0.1 + (h - 0.15) * k / (levels - 1)
        s.add(rbox(w, d, 0.025, 0.003, 2).t(0, 0, z))
        s.add(box(w - 2 * post, 0.03, 0.06).t(0, -d / 2 + 0.015, z - 0.02))
    return s


def ceiling_light(length=1.2, w=0.15):
    housing = rbox(length, w, 0.06, 0.01, 3)
    diffuser = rbox(length - 0.02, w - 0.02, 0.012, 0.005, 3).t(0, 0, -0.035)
    chains = merge(*[sweep([(x, 0, 0.03), (x, 0, 0.6)], 0.003, 8) for x in (-length / 2 + 0.1, length / 2 - 0.1)])
    return housing, diffuser, chains


def roller_door(w, h, slat=0.08):
    d = ml.Mesh()
    n = int(h / slat)
    for k in range(n):
        z = slat / 2 + k * slat
        secs = []
        prof = [(0, -slat / 2), (0.012, -slat / 2 + 0.01), (0.012, slat / 2 - 0.01), (0, slat / 2), (-0.004, slat / 2),
                (0.008, slat / 2 - 0.012), (0.008, -slat / 2 + 0.012), (-0.004, -slat / 2)]
        loop = [(-w / 2, y, zz + z) for y, zz in prof]
        d.add(loft([loop, [(w / 2, p[1], p[2]) for p in loop]]))
    box_top = rbox(w + 0.3, 0.5, 0.5, 0.03, 3).t(0, 0.2, h + 0.25)
    guides = merge(*[rbox(0.08, 0.10, h, 0.005, 2).t(s * (w / 2 + 0.06), 0, h / 2) for s in (-1, 1)])
    return d, merge(box_top, guides)


def bench(w, d, h, top_mat_thick=0.04, drawers=3):
    frame = ml.Mesh()
    for x in (-w / 2 + 0.03, w / 2 - 0.03):
        for y in (-d / 2 + 0.03, d / 2 - 0.03):
            frame.add(rbox(0.05, 0.05, h - top_mat_thick, 0.004, 2).t(x, y, (h - top_mat_thick) / 2))
            frame.add(cyl(0.03, 0.01, 24, z0=0).t(x, y, 0))
    frame.add(rbox(w - 0.06, 0.04, 0.04, 0.004, 2).t(0, d / 2 - 0.03, 0.15))
    frame.add(rbox(w - 0.06, d - 0.06, 0.02, 0.003, 1).t(0, 0, 0.15))
    cab = rbox(0.5, d - 0.08, h - top_mat_thick - 0.2, 0.01, 2).t(w / 2 - 0.3, 0, (h - top_mat_thick) / 2 + 0.07)
    for k in range(drawers):
        z = 0.25 + k * (h - 0.35) / drawers
        cab.add(rbox(0.46, 0.01, (h - 0.4) / drawers - 0.02, 0.003, 2).t(w / 2 - 0.3, -d / 2 + 0.035, z + 0.05))
        cab.add(rbox(0.15, 0.025, 0.02, 0.008, 3).t(w / 2 - 0.3, -d / 2 + 0.02, z + 0.1))
    top = rbox(w, d, top_mat_thick, 0.006, 3).t(0, 0, h - top_mat_thick / 2)
    return frame, cab, top


def sign(w, h, t=0.004):
    plate = rbox(w, t, h, 0.01, 3)
    border = merge(box(w - 0.02, t * 1.2, 0.008).t(0, 0, h / 2 - 0.02), box(w - 0.02, t * 1.2, 0.008).t(0, 0, -h / 2 + 0.02),
                   box(0.008, t * 1.2, h - 0.04).t(-w / 2 + 0.02, 0, 0), box(0.008, t * 1.2, h - 0.04).t(w / 2 - 0.02, 0, 0))
    # lightning bolt pictogram
    bolt = extrude([(-0.02, 0.08), (0.04, 0.08), (0.005, 0.01), (0.035, 0.01), (-0.035, -0.09), (-0.005, -0.01), (-0.035, -0.01)], t * 1.4)
    bolt.r(90, 0, 0)
    return plate, merge(border, bolt)


# ------------------------------------------------------------------ #1
@model(1, "env_bengkel_auto", "Bengkel automotif 12 x 10 m: lantai epoksi, dinding, pintu gulung, rak alat, lampu siling.", static=True)
def env_bengkel_auto(m):
    W, D, H = 12.0, 10.0, 5.0
    f, lines = floor_tiles(W, D, 0.15, 1.0, 0.006)
    bay = merge(*[box(0.08, 6.0, 0.002).t(x, 0, 0.001) for x in (-4.5, -1.5, 1.5, 4.5)])
    m.part("lantai_epoksi", f, "epoxy_grey", extra=[(lines, "plastic_gry"), (bay, "paint_yellow")])
    walls = ml.Mesh()
    walls.add(wall_with_openings(W, H, 0.2, [(0, 4.0, 0, 4.2)]).t(0, -D / 2, 0))
    walls.add(wall_with_openings(W, H, 0.2, [(-3, 1.6, 1.0, 2.2), (3, 1.6, 1.0, 2.2)]).t(0, D / 2, 0))
    walls.add(wall_with_openings(D, H, 0.2, [(2.5, 1.0, 0, 2.1)]).r(0, 0, 90).t(-W / 2, 0, 0))
    walls.add(wall_with_openings(D, H, 0.2, []).r(0, 0, 90).t(W / 2, 0, 0))
    roof = box(W + 0.4, D + 0.4, 0.15).t(0, 0, H + 0.075)
    trusses = merge(*[rbox(0.1, D, 0.25, 0.01, 1).t(x, 0, H - 0.125) for x in (-4.5, -1.5, 1.5, 4.5)])
    skirting = merge(box(W, 0.02, 1.2).t(0, D / 2 - 0.11, 0.6), box(0.02, D, 1.2).t(W / 2 - 0.11, 0, 0.6))
    m.part("dinding", merge(walls, roof), "wall_paint", extra=[(trusses, "steel_dark"), (skirting, "paint_blue")])
    door, frame = roller_door(4.0, 4.2)
    m.part("pintu_gulung", door.t(0, -D / 2 - 0.15, 0), "paint_silver", pivot=(0, -D / 2 - 0.15, 0),
           joint=("prismatic", (0, 0, 1), 0, 4.0), extra=[(frame.t(0, -D / 2 - 0.15, 0), "steel_dark")])
    racks = ml.Mesh()
    for x in (-4.5, -2.0):
        racks.add(shelving(2.0, 0.6, 2.2, 5).t(x, D / 2 - 0.45, 0))
    pegboard = rbox(2.4, 0.02, 1.2, 0.005, 2).t(2.5, D / 2 - 0.11, 1.5)
    holes = merge(*[cyl(0.004, 0.005, 8).r(90, 0, 0).t(1.35 + i * 0.1, D / 2 - 0.125, 0.95 + j * 0.1) for i in range(24) for j in range(12)])
    m.part("rak_alat", racks, "paint_blue", pivot=(-3.25, D / 2 - 0.45, 0), extra=[(pegboard, "plastic_gry"), (holes, "plastic_blk")])
    lights, diff, chains = ml.Mesh(), ml.Mesh(), ml.Mesh()
    for x in (-4.5, -1.5, 1.5, 4.5):
        for y in (-3, 0, 3):
            h, d_, c = ceiling_light()
            lights.add(h.t(x, y, H - 0.65))
            diff.add(d_.t(x, y, H - 0.65))
            chains.add(c.t(x, y, H - 0.65))
    m.part("lampu_siling", lights, "paint_white", pivot=(0, 0, H - 0.65), extra=[(diff, "led_white"), (chains, "steel")])


# ------------------------------------------------------------------ #2
@model(2, "env_bengkel_elektrik", "Bengkel elektrik 10 x 8 m: lantai, dinding, bangku kerja, rak kabel (trunking/cable tray), papan tanda keselamatan.", static=True)
def env_bengkel_elektrik(m):
    W, D, H = 10.0, 8.0, 3.6
    f, lines = floor_tiles(W, D, 0.1, 0.6, 0.004)
    m.part("lantai", f, "epoxy_green", extra=[(lines, "plastic_gry")])
    walls = merge(wall_with_openings(W, H, 0.15, [(-3, 1.0, 0, 2.1)]).t(0, -D / 2, 0),
                  wall_with_openings(W, H, 0.15, [(-2.5, 1.5, 1.0, 2.2), (0, 1.5, 1.0, 2.2), (2.5, 1.5, 1.0, 2.2)]).t(0, D / 2, 0),
                  wall_with_openings(D, H, 0.15, []).r(0, 0, 90).t(-W / 2, 0, 0),
                  wall_with_openings(D, H, 0.15, []).r(0, 0, 90).t(W / 2, 0, 0))
    ceil = box(W, D, 0.05).t(0, 0, H + 0.025)
    grid = merge(*[box(0.02, D, 0.01).t(-W / 2 + i * 0.6, 0, H - 0.005) for i in range(1, 17)],
                 *[box(W, 0.02, 0.01).t(0, -D / 2 + j * 0.6, H - 0.005) for j in range(1, 14)])
    m.part("dinding", merge(walls, ceil), "wall_paint", extra=[(grid, "paint_white")])
    benches = [ml.Mesh(), ml.Mesh(), ml.Mesh()]
    for x in (-2.5, 0.0, 2.5):
        for y in (-0.8, 1.2):
            fr, cab, top = bench(2.0, 0.8, 0.9)
            benches[0].add(fr.t(x, y, 0))
            benches[1].add(cab.t(x, y, 0))
            benches[2].add(top.t(x, y, 0))
            panel = rbox(1.8, 0.03, 0.6, 0.005, 2).t(x, y + 0.42, 1.25)
            benches[1].add(panel)
            for k in range(4):
                benches[1].add(rbox(0.086, 0.02, 0.086, 0.003, 2).t(x - 0.6 + k * 0.4, y + 0.40, 1.15))
    m.part("bangku_kerja", benches[2], "wood", pivot=(0, 0, 0.9), extra=[(benches[0], "steel_dark"), (benches[1], "paint_grey")])
    tray = ml.Mesh()
    for side in (-1, 1):
        y = side * (D / 2 - 0.3)
        tray.add(box(W - 0.4, 0.3, 0.003).t(0, y, 3.0))
        tray.add(box(W - 0.4, 0.003, 0.08).t(0, y - 0.15, 3.04))
        tray.add(box(W - 0.4, 0.003, 0.08).t(0, y + 0.15, 3.04))
        for i in range(int((W - 0.4) / 0.3)):
            tray.add(box(0.02, 0.3, 0.004).t(-W / 2 + 0.35 + i * 0.3, y, 2.997))
        for i in range(-4, 5):
            tray.add(cyl(0.006, 0.55, 12, z0=3.0).t(i * 1.1, y, 0))
    cables = merge(*[sweep([(-W / 2 + 0.2, s * (D / 2 - 0.3) + k * 0.03 - 0.06, 3.015 + 0.012 * (k % 2)),
                            (W / 2 - 0.2, s * (D / 2 - 0.3) + k * 0.03 - 0.06, 3.015 + 0.012 * (k % 2))], 0.008, 12)
                     for s in (-1, 1) for k in range(5)])
    m.part("rak_kabel", tray, "steel", pivot=(0, 0, 3.0), extra=[(cables, "plastic_blk")])
    plates, marks = ml.Mesh(), ml.Mesh()
    for x in (-3.5, 0.0, 3.5):
        p, mk = sign(0.6, 0.4)
        plates.add(p.t(x, D / 2 - 0.08, 2.5))
        marks.add(mk.t(x, D / 2 - 0.085, 2.5))
    m.part("papan_tanda", plates, "paint_yellow", pivot=(0, D / 2 - 0.08, 2.5), extra=[(marks, "plastic_blk")])


# ------------------------------------------------------------------ #3
def terrace_facade(n_units=3, unit_w=6.0, H=3.2):
    """Two-storey terrace row facing -Y."""
    walls = ml.Mesh()
    trims = ml.Mesh()
    glass = ml.Mesh()
    roof = ml.Mesh()
    total = n_units * unit_w
    for u in range(n_units):
        x0 = -total / 2 + u * unit_w + unit_w / 2
        op = [(x0 - 1.5, 1.2, 0.0, 2.1), (x0 + 1.0, 1.8, 0.9, 2.1)]
        walls.add(wall_with_openings(unit_w, H, 0.2, [(o[0] - x0, o[1], o[2], o[3]) for o in op]).t(x0, 0, 0))
        walls.add(wall_with_openings(unit_w, H, 0.2, [(-1.0, 1.8, 0.9, 2.2), (1.4, 1.8, 0.9, 2.2)]).t(x0, 0, H))
        for ox, ow, zb, zt in op[1:] + [(x0 - 1.0, 1.8, H + 0.9, H + 2.2), (x0 + 1.4, 1.8, H + 0.9, H + 2.2)]:
            glass.add(box(ow, 0.01, zt - zb).t(ox, 0, (zb + zt) / 2))
            trims.add(box(ow + 0.1, 0.25, 0.06).t(ox, -0.03, zb - 0.03))
            trims.add(box(0.04, 0.03, zt - zb).t(ox, -0.01, (zb + zt) / 2))
        door = box(1.0, 0.05, 2.05).t(x0 - 1.5, 0.05, 1.025)
        trims.add(door)
        # party wall fins
        walls.add(box(0.2, 0.6, 2 * H + 0.4).t(-total / 2 + u * unit_w, -0.2, H + 0.2))
        # pitched roof
        secs = []
        for k in range(2):
            x = -total / 2 + u * unit_w + k * unit_w
            secs.append([(x, -0.8, 2 * H), (x, 4.5, 2 * H + 2.2), (x, 9.8, 2 * H), (x, 9.8, 2 * H - 0.15),
                         (x, 4.5, 2 * H + 2.05), (x, -0.8, 2 * H - 0.15)][::-1])
        roof.add(loft(secs))
        for r in range(18):
            y = -0.8 + r * 0.3
            z = 2 * H + (y + 0.8) / 5.3 * 2.2
            roof.add(box(unit_w, 0.03, 0.02).t(x0, y, z + 0.005))
    walls.add(box(total, 0.3, 0.25).t(0, -0.05, H))  # floor band
    return walls, trims, glass, roof


@model(3, "env_rumah_luar", "Luar rumah teres: fasad rumah teres, dinding belakang, porch, pagar, rumput, kedai bumbung rata.", static=True)
def env_rumah_luar(m):
    walls, trims, glass, roof = terrace_facade()
    m.part("fasad_rumah_teres", walls, "wall_paint", extra=[(trims, "paint_white"), (glass, "glass"), (roof, "roof_tile")])
    back = wall_with_openings(18.0, 6.4, 0.2, [(-6.0, 0.8, 1.6, 2.4), (0, 0.8, 1.6, 2.4), (6, 0.8, 1.6, 2.4)]).t(0, 9.0, 0)
    sides = merge(box(0.2, 9.0, 6.4).t(-9.0, 4.5, 3.2), box(0.2, 9.0, 6.4).t(9.0, 4.5, 3.2))
    m.part("dinding_belakang", merge(back, sides), "wall_paint", pivot=(0, 9.0, 0))
    porch = ml.Mesh()
    cols = ml.Mesh()
    for u in range(3):
        x0 = -6.0 + u * 6.0
        porch.add(box(5.8, 3.0, 0.15).t(x0, -1.6, 0.075))
        porch.add(box(5.9, 3.2, 0.12).t(x0, -1.6, 2.9))
        for s in (-1, 1):
            cols.add(rbox(0.25, 0.25, 2.8, 0.02, 2).t(x0 + s * 2.6, -3.0, 1.45))
        for k in range(30):
            porch.add(box(0.05, 3.0, 0.001).t(x0 - 2.9 + k * 0.2, -1.6, 0.1505))
    m.part("porch", porch, "concrete", pivot=(0, -1.6, 0), extra=[(cols, "paint_white")])
    fence = ml.Mesh()
    gate = ml.Mesh()
    for u in range(3):
        x0 = -6.0 + u * 6.0
        fence.add(rbox(0.3, 0.3, 1.5, 0.01, 2).t(x0 - 3.0, -5.0, 0.75))
        fence.add(box(1.4, 0.2, 0.5).t(x0 - 2.2, -5.0, 0.25))
        for k in range(10):
            gate.add(rbox(0.025, 0.025, 1.0, 0.002, 1).t(x0 - 1.4 + k * 0.38, -5.0, 0.6))
        gate.add(box(3.8, 0.04, 0.05).t(x0 + 0.3, -5.0, 1.1))
        gate.add(box(3.8, 0.04, 0.05).t(x0 + 0.3, -5.0, 0.15))
    fence.add(rbox(0.3, 0.3, 1.5, 0.01, 2).t(9.0, -5.0, 0.75))
    m.part("pagar", fence, "brick", pivot=(0, -5.0, 0), extra=[(gate, "steel_dark")])
    rnd = random.Random(3)
    grass = box(40, 30, 0.05).t(0, 0, -0.025)
    blades = ml.Mesh()
    for _ in range(1500):
        x, y = rnd.uniform(-19, 19), rnd.uniform(-14, 14)
        if -9.2 < x < 9.2 and -5.2 < y < 9.2:
            continue
        h = rnd.uniform(0.04, 0.10)
        blades.add(extrude([(-0.006, 0), (0.006, 0), (0.0, h)], 0.002).r(90, 0, rnd.uniform(0, 360)).t(x, y, 0))
    drive = box(17.8, 1.8, 0.04).t(0, -4.0, 0.02)
    m.part("rumput", grass, "grass", extra=[(blades, "foliage"), (drive, "concrete")])
    sx, sy = 14.0, -0.0
    shop = merge(wall_with_openings(8.0, 3.6, 0.2, [(-1.5, 3.0, 0, 2.8), (2.4, 1.5, 0, 2.2)]).t(sx, sy - 3.0, 0),
                 box(8.0, 0.2, 3.6).t(sx, sy + 3.0, 1.8), box(0.2, 6.0, 3.6).t(sx - 4.0, sy, 1.8), box(0.2, 6.0, 3.6).t(sx + 4.0, sy, 1.8))
    slab = box(8.6, 6.6, 0.25).t(sx, sy, 3.725)
    parapet = merge(box(8.6, 0.15, 0.6).t(sx, sy - 3.225, 4.15), box(8.6, 0.15, 0.6).t(sx, sy + 3.225, 4.15),
                    box(0.15, 6.6, 0.6).t(sx - 4.225, sy, 4.15), box(0.15, 6.6, 0.6).t(sx + 4.225, sy, 4.15))
    signboard = rbox(6.0, 0.1, 0.7, 0.02, 2).t(sx, sy - 3.2, 3.4)
    shutter = roller_door(3.0, 2.8)[0].t(sx - 1.5, sy - 3.1, 0)
    m.part("kedai_bumbung_rata", merge(shop, slab, parapet), "wall_paint", pivot=(sx, sy, 0),
           extra=[(signboard, "paint_blue"), (shutter, "paint_silver")])


# ------------------------------------------------------------------ #4
@model(4, "env_bilik", "Bilik tidur 4 x 3.5 m: dinding, siling, tingkap, katil, meja (untuk latihan aircond/pendawaian).", static=True)
def env_bilik(m):
    W, D, H = 4.0, 3.5, 2.8
    walls = merge(wall_with_openings(W, H, 0.12, [(0.8, 1.4, 0.9, 2.1)]).t(0, D / 2, 0),
                  wall_with_openings(W, H, 0.12, [(-1.3, 0.9, 0, 2.1)]).t(0, -D / 2, 0),
                  wall_with_openings(D, H, 0.12, []).r(0, 0, 90).t(-W / 2, 0, 0),
                  wall_with_openings(D, H, 0.12, []).r(0, 0, 90).t(W / 2, 0, 0))
    floor = box(W, D, 0.05).t(0, 0, -0.025)
    planks = merge(*[box(W, 0.003, 0.001).t(0, -D / 2 + k * 0.15, 0.0005) for k in range(1, 23)])
    skirting = merge(box(W, 0.015, 0.08).t(0, D / 2 - 0.068, 0.04), box(W, 0.015, 0.08).t(0, -D / 2 + 0.068, 0.04),
                     box(0.015, D, 0.08).t(-W / 2 + 0.068, 0, 0.04), box(0.015, D, 0.08).t(W / 2 - 0.068, 0, 0.04))
    m.part("dinding", walls, "wall_paint", extra=[(floor, "wood"), (planks, "wood_dark"), (skirting, "paint_white")])
    ceil = box(W, D, 0.03).t(0, 0, H + 0.015)
    cornice = merge(*[sweep([(-W / 2 + 0.06, s * (D / 2 - 0.07), H - 0.03), (W / 2 - 0.06, s * (D / 2 - 0.07), H - 0.03)], 0.03, 16) for s in (-1, 1)])
    m.part("siling", ceil, "paint_white", pivot=(0, 0, H), extra=[(cornice, "paint_white")])
    frame = ml.Mesh()
    ow, zb, zt = 1.4, 0.9, 2.1
    for z in (zb, zt):
        frame.add(box(ow, 0.08, 0.05).t(0, 0, z))
    for x in (-ow / 2, 0, ow / 2):
        frame.add(box(0.05, 0.08, zt - zb).t(x, 0, (zb + zt) / 2))
    frame.add(box(ow + 0.1, 0.2, 0.03).t(0, -0.1, zb - 0.015))
    g = merge(box(ow / 2 - 0.05, 0.006, zt - zb - 0.05).t(-ow / 4, 0, (zb + zt) / 2),
              box(ow / 2 - 0.05, 0.006, zt - zb - 0.05).t(ow / 4, 0.02, (zb + zt) / 2))
    grill = merge(*[cyl(0.006, zt - zb, 12, z0=zb).t(-ow / 2 + k * 0.1, 0.07, 0) for k in range(1, 14)])
    m.part("tingkap", frame.t(0.8, D / 2, 0), "alu", pivot=(0.8, D / 2, zb), extra=[(g.t(0.8, D / 2, 0), "glass"), (grill.t(0.8, D / 2, 0), "steel_dark")])
    bx, by = -1.0, 0.6
    bed_frame = merge(rbox(1.6, 2.0, 0.25, 0.02, 3).t(0, 0, 0.25), rbox(1.7, 0.08, 1.0, 0.02, 3).t(0, 1.04, 0.5),
                      *[rbox(0.06, 0.06, 0.15, 0.005, 2).t(sx * 0.75, sy * 0.95, 0.075) for sx in (-1, 1) for sy in (-1, 1)])
    mattress = rbox(1.55, 1.95, 0.22, 0.06, 6).t(0, 0, 0.485)
    pillows = merge(*[ml.ellipsoid(0.32, 0.18, 0.07, 32).t(sx * 0.38, 0.75, 0.66) for sx in (-1, 1)])
    m.part("katil", bed_frame.r(0, 0, 90).t(bx, by, 0), "wood_dark", pivot=(bx, by, 0),
           extra=[(mattress.r(0, 0, 90).t(bx, by, 0), "fabric_bed"), (pillows.r(0, 0, 90).t(bx, by, 0), "plastic_wht")])
    tx, ty = 1.4, -0.9
    top = rbox(1.2, 0.6, 0.03, 0.005, 3).t(0, 0, 0.75)
    legs = merge(*[rbox(0.04, 0.04, 0.735, 0.004, 2).t(sx * 0.56, sy * 0.26, 0.3675) for sx in (-1, 1) for sy in (-1, 1)])
    drawer = rbox(0.4, 0.55, 0.12, 0.005, 2).t(0.35, 0, 0.67)
    knobs = sphere(0.012, 16).t(0.35, -0.285, 0.67)
    m.part("meja", top.r(0, 0, 90).t(tx, ty, 0), "wood", pivot=(tx, ty, 0),
           extra=[(merge(legs, drawer).r(0, 0, 90).t(tx, ty, 0), "wood"), (knobs.r(0, 0, 90).t(tx, ty, 0), "chrome")])


# ------------------------------------------------------------------ #5
@model(5, "env_laman_solar", "Laman solar: bumbung rata konkrit dengan parapet, saliran dan tapak konkrit untuk pemasangan PV.", static=True)
def env_laman_solar(m):
    W, D = 16.0, 12.0
    slab = box(W, D, 0.3).t(0, 0, -0.15)
    parapet = merge(box(W, 0.2, 1.0).t(0, D / 2 - 0.1, 0.5), box(W, 0.2, 1.0).t(0, -D / 2 + 0.1, 0.5),
                    box(0.2, D, 1.0).t(W / 2 - 0.1, 0, 0.5), box(0.2, D, 1.0).t(-W / 2 + 0.1, 0, 0.5))
    coping = merge(box(W + 0.1, 0.3, 0.05).t(0, D / 2 - 0.1, 1.025), box(W + 0.1, 0.3, 0.05).t(0, -D / 2 + 0.1, 1.025),
                   box(0.3, D, 0.05).t(W / 2 - 0.1, 0, 1.025), box(0.3, D, 0.05).t(-W / 2 + 0.1, 0, 1.025))
    plinths = merge(*[box(0.4, 0.4, 0.15).t(-6 + i * 2.0, -3.0 + j * 2.5, 0.075) for i in range(7) for j in range(3)])
    membrane_joints = merge(*[box(0.01, D - 0.4, 0.002).t(-W / 2 + k * 1.0, 0, 0.001) for k in range(1, 16)])
    drains = merge(*[lathe([(0, 0), (0.12, 0), (0.12, 0.03), (0.1, 0.06), (0, 0.07)], 32,
                           lambda th, r, z: r * (0.7 if (int(th / TAU * 24) % 2 and z > 0.03) else 1)).t(x, D / 2 - 0.5, 0) for x in (-6, 0, 6)])
    stair = merge(rbox(3.0, 2.5, 2.6, 0.02, 2).t(5.5, 3.8, 1.3), rbox(1.0, 0.05, 2.1, 0.01, 2).t(5.5, 2.53, 1.05))
    railing = merge(sweep([(-7.5, -5.85, 1.05), (7.5, -5.85, 1.05)], 0.02, 12),
                    *[sweep([(x, -5.85, 1.05), (x, -5.85, 1.5)], 0.015, 10) for x in range(-7, 8)],
                    sweep([(-7.5, -5.85, 1.5), (7.5, -5.85, 1.5)], 0.025, 12))
    m.part("bumbung_rata", merge(slab, parapet), "concrete",
           extra=[(coping, "paint_white"), (plinths, "concrete"), (membrane_joints, "asphalt"), (drains, "plastic_blk"),
                  (stair, "wall_paint"), (railing, "steel")])


# ------------------------------------------------------------------ #6
@model(6, "env_kereta_dalam", "Pandangan dalam kereta: kabin, kerusi, pintu, cermin hadapan dan jalan di luar.", static=True)
def env_kereta_dalam(m):
    # cabin shell from the sedan body, inside faces visible: build thin floor/roof/pillars
    shell = ml.Mesh()
    shell.add(rbox(2.2, 1.5, 0.05, 0.02, 3).t(-0.35, 0, 0.35))  # floor
    shell.add(rbox(1.5, 1.35, 0.03, 0.05, 4).t(-0.25, 0, 1.40))  # headliner
    for s in (-1, 1):
        for x0, x1 in ((0.42, 0.85), (-0.85, -1.25)):
            shell.add(sweep([(x1, s * 0.70, 0.98), (x0, s * 0.68, 1.38)], 0.04, 16))
        shell.add(sweep([(-0.05, s * 0.72, 0.98), (-0.08, s * 0.68, 1.39)], 0.035, 16))
    tunnel = rbox(1.6, 0.25, 0.18, 0.06, 5).t(-0.2, 0, 0.44)
    dash, trim = dash_like()
    m.part("kabin", shell, "fabric", extra=[(tunnel, "plastic_blk"), (dash, "plastic_gry"), (trim, "plastic_blk")])
    seats = ml.Mesh()
    for y in (-0.38, 0.38):
        cush = loft([[(x, y + yy, 0.42 + zz) for yy, zz in ml.superellipse(0.52, 0.14, 3, 48)] for x in [-0.28 + 0.56 * k / 12 for k in range(13)]])
        back = loft([[(-0.30 + 0.25 * (z - 0.45) / 0.65 * -0.2 + xx, y + yy, z) for xx, yy in [(a, b) for a, b in ml.superellipse(0.14, 0.50, 3, 48)]]
                     for z in [0.48 + 0.62 * k / 16 for k in range(17)]])
        head = rbox(0.10, 0.28, 0.20, 0.05, 5).t(-0.40, y, 1.22)
        rails = merge(*[cyl(0.006, 0.08, 12, z0=1.08).t(-0.38, y + s * 0.08, 0) for s in (-1, 1)])
        seats.add(cush, back, head, rails)
    rear = loft([[(x, yy, 0.42 + zz) for yy, zz in ml.superellipse(1.35, 0.14, 3, 64)] for x in [-1.45 + 0.5 * k / 10 for k in range(11)]])
    rear_b = rbox(0.14, 1.35, 0.6, 0.05, 5).r(0, -12, 0).t(-1.5, 0, 0.78)
    seats.add(rear, rear_b)
    m.part("kerusi", seats, "fabric", pivot=(-0.3, 0, 0.42))
    doors = ml.Mesh()
    trims = ml.Mesh()
    for s in (-1, 1):
        doors.add(rbox(1.0, 0.06, 0.62, 0.03, 4).t(0.4, s * 0.79, 0.68))
        doors.add(rbox(0.85, 0.06, 0.55, 0.03, 4).t(-0.6, s * 0.79, 0.68))
        trims.add(rbox(0.30, 0.08, 0.05, 0.02, 3).t(0.30, s * 0.75, 0.82))
        trims.add(rbox(0.12, 0.03, 0.04, 0.012, 3).t(0.70, s * 0.755, 0.92))
        trims.add(merge(*[cyl(0.002, 0.001, 8).r(90, 0, 0).t(0.30 + i * 0.012, s * 0.755, 0.55 + j * 0.012) for i in range(10) for j in range(6)]))
    m.part("pintu", doors, "plastic_gry", pivot=(0.9, 0, 0.68), extra=[(trims, "plastic_blk")])
    ws = []
    for k in range(21):
        t = k / 20
        x = 0.45 + 0.42 * t
        z = 1.38 - 0.40 * t
        ws.append([(x, y, z + dz) for y, dz in ml.superellipse(1.30 + 0.12 * t, 0.006, 6, 48)])
    wind = loft(ws)
    mirror = merge(rbox(0.03, 0.22, 0.07, 0.02, 4).t(0.70, 0, 1.28), cyl(0.008, 0.06, 12).t(0.72, 0, 1.33))
    wipers = merge(*[sweep([(0.88, y, 0.99), (0.73, y + 0.35, 1.13)], 0.005, 8) for y in (-0.55, 0.0)])
    m.part("cermin_hadapan", wind, "glass", pivot=(0.66, 0, 1.18), extra=[(mirror, "plastic_blk"), (wipers, "plastic_blk")])
    road = box(200, 12, 0.1).t(40, -1.5, -0.05)
    marks = merge(*[box(3.0, 0.12, 0.002).t(-60 + k * 9.0, -1.5 + 2.0, 0.001) for k in range(22)],
                  box(200, 0.15, 0.002).t(40, 4.2, 0.001), box(200, 0.15, 0.002).t(40, -7.2, 0.001))
    verge = merge(box(200, 10, 0.1).t(40, 10.5, 0.0), box(200, 10, 0.1).t(40, -13.5, 0.0))
    poles = merge(*[cyl(0.08, 6.0, 16, z0=0).t(-50 + k * 25, 6.5, 0) for k in range(8)])
    m.part("jalan_di_luar", road, "asphalt", extra=[(marks, "paint_white"), (verge, "grass"), (poles, "concrete")])


def dash_like():
    return cv.dash_mesh()


# ------------------------------------------------------------------ #7
@model(7, "sky", "Kubah langit siang (rujukan #7 sky.hdr/sky.env). Dalam Gazebo gunakan worlds/sky_day.sdf yang menetapkan <sky>; model ini kubah statik pilihan.", static=True)
def sky(m):
    R = 500.0
    dome = sphere(R, 128, 64)
    dome.map(lambda p: (p[0], p[1], max(p[2], -20.0)))
    dome.f = [(a, c, b) for a, b, c in dome.f]  # normals inward
    sun_disc = sphere(8.0, 32).t(250, -200, 300)
    m.part("sky", dome, "led_blue", extra=[(sun_disc, "led_white")], mass=1.0)
