"""Kenderaan dan enjin (#8-#18) plus the car interior environment helpers."""
import math

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box
from common import tyre, rim, lug_nut, gauge_body, gauge_ticks, needle, knob, cable, screw_head
from registry import model

TAU = math.tau


# ====================================================================== car
AXLE_F, AXLE_R = 1.38, -1.32
TRACK = 0.78
WR, WRIM = 0.316, 0.2032


def wheel_meshes(cx, cy, side):
    t = tyre(WR, 0.205, WRIM * 1.0)
    r = rim(WRIM * 0.98, 0.17, spokes=5)
    if side < 0:
        r.r(0, 0, 180)
    return t.t(cx, cy, WR), r.t(cx, cy, WR)


def engine_core(x0=1.55, z0=0.45, scale=1.0):
    """Transverse inline-4 under the hood. Returns dict of named sub-meshes."""
    s = scale
    blk = rbox(0.40 * s, 0.56 * s, 0.30 * s, 0.02, 3).t(x0, 0, z0 + 0.15 * s)
    for k in range(4):  # cylinder bulges
        blk.add(cyl(0.05 * s, 0.26 * s, 48).r(0, 90, 0).t(x0 - 0.2 * s, -0.21 * s + k * 0.14 * s, z0 + 0.16 * s))
    head = rbox(0.34 * s, 0.56 * s, 0.10 * s, 0.015, 3).t(x0, 0, z0 + 0.35 * s)
    cover = rbox(0.30 * s, 0.52 * s, 0.06 * s, 0.025, 5).t(x0, 0, z0 + 0.43 * s)
    for k in range(6):
        cover.add(rbox(0.26 * s, 0.006, 0.012, 0.003, 2).t(x0, -0.2 * s + k * 0.08 * s, z0 + 0.465 * s))
    blk.add(head, cover)
    oil_cap = lathe([(0, 0), (0.028, 0), (0.028, 0.018), (0.024, 0.024), (0, 0.024)], 48,
                    lambda th, r, z: r * (1 - 0.04 * (math.cos(th * 16) > 0.6)) if r > 0.02 else r).t(x0 + 0.06, 0.12, z0 + 0.46 * s)
    dip_path = [(x0 - 0.17, 0.25, z0 + 0.08), (x0 - 0.2, 0.25, z0 + 0.30), (x0 - 0.18, 0.25, z0 + 0.50)]
    dipstick = merge(cable(dip_path, 0.004),
                     torus(0.018, 0.005, 32, 12).r(90, 0, 0).t(x0 - 0.18, 0.25, z0 + 0.525),
                     )
    sump = lathe([(0, 0), (0.001, 0)], 4)  # placeholder replaced below
    sump = rbox(0.36 * s, 0.50 * s, 0.11 * s, 0.025, 4).t(x0, 0, z0 - 0.04 * s)
    for k in range(9):
        sump.add(rbox(0.36 * s, 0.006, 0.08 * s, 0.002, 1).t(x0, -0.22 * s + k * 0.055 * s, z0 - 0.05 * s))
    drain = merge(ml.hexnut(0.017, 0.010).t(0, 0, 0.005), cyl(0.012, 0.003, 32, z0=0.0)).r(180, 0, 0).t(x0 + 0.08, 0.1, z0 - 0.096 * s)
    filt = lathe([(0, 0), (0.038, 0), (0.040, 0.006), (0.040, 0.085), (0.036, 0.092), (0, 0.092)], 64,
                 lambda th, r, z: r * (1 + 0.012 * math.cos(th * 30)) if 0.01 < z < 0.08 and r > 0.039 else r)
    filt.r(0, 90, 0).t(x0 + 0.20 * s, -0.12, z0 + 0.06)
    return dict(engine=blk, oil_cap=oil_cap, dipstick=dipstick, sump=sump, drain_plug=drain, oil_filter=filt)


# ============================================================== interior
def dash_mesh():
    secs = []
    for k in range(41):
        y = -0.75 + 1.5 * k / 40
        loop = [(0.65 + x, y, 0.85 + z) for x, z in
                [(0.30, -0.25), (0.30, 0.10), (0.20, 0.16), (0.02, 0.15), (-0.08, 0.10),
                 (-0.12, 0.02), (-0.10, -0.12), (-0.02, -0.25)]]
        # cluster hood bump on driver side
        if 0.18 < y < 0.58:
            b = math.sin(math.pi * (y - 0.18) / 0.4)
            loop = [(p[0], p[1], p[2] + 0.05 * b if p[2] > 0.95 else p[2]) for p in loop]
        secs.append(loop[::-1])
    dash = loft(secs)
    vents = ml.Mesh()
    for y in (-0.55, -0.08, 0.08):
        vents.add(rbox(0.02, 0.12, 0.05, 0.006, 3).t(0.535, y, 0.88))
        for k in range(4):
            vents.add(rbox(0.01, 0.11, 0.004, 0, 1).t(0.53, y, 0.865 + k * 0.01))
    console = rbox(0.30, 0.22, 0.45, 0.03, 4).t(0.48, 0, 0.55)
    return dash, merge(vents, console)


@model(9, "car_interior", "Papan pemuka kereta: stereng, kluster instrumen dengan jarum, lampu amaran dan suis kunci.")
def car_interior(m):
    dash, trim = dash_mesh()
    m.part("dash", dash, "plastic_gry", mass=12, extra=[(trim, "plastic_blk")])
    col = (0.50, 0.38, 0.80)
    sw = merge(torus(0.185, 0.016, 128, 20),
               *[rbox(0.15, 0.035, 0.015, 0.006, 3).t(0.09, 0, 0).r(0, 0, a) for a in (0, 180, 270)],
               lathe([(0, -0.03), (0.06, -0.03), (0.07, 0.0), (0.06, 0.03), (0, 0.035)], 64))
    sw.add(cyl(0.025, 0.25, 32, z0=-0.28))
    sw.r(0, -65, 0).t(*col)
    m.part("steering", sw, "leather", pivot=col, joint=("revolute", (math.cos(math.radians(25)) * -1, 0, math.sin(math.radians(25))), -540, 540))
    cl_c = (0.60, 0.38, 0.98)
    cluster = merge(rbox(0.03, 0.34, 0.14, 0.02, 4).t(0, 0, 0),
                    gauge_body(0.055, 0.012).r(0, -90, 0).t(-0.015, 0.075, 0),
                    gauge_body(0.055, 0.012).r(0, -90, 0).t(-0.015, -0.075, 0)).t(*cl_c)
    ticks = merge(gauge_ticks(0.055, 0.0125).r(0, 0, -90).r(0, -90, 0).t(-0.015, 0.075, 0),
                  gauge_ticks(0.055, 0.0125).r(0, 0, -90).r(0, -90, 0).t(-0.015, -0.075, 0)).t(*cl_c)
    m.part("cluster", cluster, "plastic_blk", extra=[(ticks, "plastic_wht")])
    for nm, dy in (("needle_speed", 0.075), ("needle_rpm", -0.075)):
        piv = (cl_c[0] - 0.029, cl_c[1] + dy, cl_c[2])
        n = needle(0.045, 0, 0.003).r(0, 0, 0)
        n.r(0, -90, 0).r(-135, 0, 0)
        m.part(nm, n.t(*piv), "led_red", pivot=piv, joint=("revolute", (1, 0, 0), 0, 270))
    lamps = (("lamp_oil", "led_red", -0.03), ("lamp_battery", "led_red", -0.01), ("lamp_temp", "led_red", 0.01),
             ("lamp_engine", "led_amber", 0.03))
    for nm, mat, dy in lamps:
        c = (cl_c[0] - 0.017, cl_c[1] + dy, cl_c[2] - 0.045)
        lamp = rbox(0.004, 0.014, 0.012, 0.002, 2).t(*c)
        m.part(nm, lamp, mat, pivot=c)
    ig = (0.52, 0.18, 0.78)
    bezel = lathe([(0.008, 0), (0.024, 0), (0.026, 0.006), (0.02, 0.012), (0.008, 0.012)], 64, closed=True)
    barrel = cyl(0.009, 0.010, 48, z0=0).add(rbox(0.012, 0.0025, 0.004, 0, 1).t(0, 0, 0.010))
    m.part("ignition", merge(bezel, barrel).r(0, -90, 0).t(*ig), "chrome", pivot=ig,
           extra=[(cyl(0.013, 0.004, 48, z0=0.0).r(0, -90, 0).t(ig[0] - 0.001, ig[1], ig[2]), "plastic_blk")])
    blade = extrude([(0, -0.004), (0.035, -0.004), (0.04, -0.001), (0.04, 0.003), (0, 0.004)], 0.002)
    # key teeth
    blade = extrude([(0, -0.004)] + [(0.004 + 0.005 * k, -0.004 + (0.0015 if k % 2 else 0.0)) for k in range(7)]
                    + [(0.04, -0.001), (0.04, 0.004), (0, 0.004)], 0.002)
    bow = rbox(0.03, 0.026, 0.009, 0.008, 4).t(-0.016, 0, 0)
    bow.add(tube(0.006, 0.0035, 0.0095, 24).t(-0.024, 0, 0))
    bow = bow.r(90, 0, 0).t(ig[0] - 0.03, ig[1], ig[2])
    blade = blade.r(90, 0, 0).t(ig[0] - 0.03, ig[1], ig[2])
    m.part("key", bow, "plastic_blk", pivot=ig, joint=("revolute", (1, 0, 0), 0, 90), extra=[(blade, "steel")])


# ============================================================== engines
def coil_pack(h=0.11):
    body = merge(cyl(0.014, h, 48, z0=-h), rbox(0.05, 0.035, 0.03, 0.006, 3).t(0, 0, 0.015))
    return body


@model(10, "engine_4cyl", "Enjin 4 silinder sebaris untuk latihan tukar palam pencucuh (coil, plug, connector boleh dicabut).")
def engine_4cyl(m):
    blk = rbox(0.56, 0.34, 0.36, 0.02, 3).t(0, 0, 0.18)
    for k in range(4):
        x = -0.21 + k * 0.14
        blk.add(cyl(0.055, 0.30, 64).t(x, 0.17, 0.20))
        blk.add(rbox(0.012, 0.36, 0.30, 0.003, 1).t(x + 0.07, 0, 0.18))
    blk.add(rbox(0.12, 0.40, 0.18, 0.02, 3).t(-0.32, 0, 0.12))  # timing case
    blk.add(lathe([(0, 0), (0.09, 0), (0.09, 0.03), (0.07, 0.035), (0, 0.035)], 96).r(0, -90, 0).t(-0.38, 0, 0.08))
    blk.add(rbox(0.50, 0.30, 0.10, 0.03, 4).t(0, 0, -0.04))  # sump
    m.part("block", blk, "cast_iron", mass=85)
    head = rbox(0.56, 0.30, 0.12, 0.012, 3).t(0, 0, 0.42)
    for k in range(4):  # ports
        head.add(rbox(0.05, 0.06, 0.04, 0.01, 3).t(-0.21 + k * 0.14, -0.17, 0.42))
        head.add(cyl(0.022, 0.06, 48).r(90, 0, 0).t(-0.21 + k * 0.14, 0.17, 0.43))
    m.part("head", head, "alu", mass=18)
    cover = rbox(0.54, 0.26, 0.07, 0.03, 6).t(0, 0, 0.515)
    for k in range(9):
        cover.add(rbox(0.008, 0.20, 0.01, 0.003, 2).t(-0.24 + k * 0.06, 0, 0.553))
    # cover bolts
    bolts = merge(*[ml.hexnut(0.010, 0.006).t(x, y, 0.553) for x in (-0.25, 0.25) for y in (-0.1, 0.1)])
    m.part("cover", cover, "paint_red", mass=2.5, extra=[(bolts, "steel")])
    for k in range(4):
        x = -0.21 + k * 0.14
        top = 0.55
        m.part(f"coil_{k + 1}", coil_pack().t(x, 0, top + 0.035), "plastic_blk", pivot=(x, 0, top),
               joint=("prismatic", (0, 0, 1), 0, 0.15))
    for k in range(4):
        x = -0.21 + k * 0.14
        hole = merge(tube(0.020, 0.0145, 0.012, 64, z0=0.0), tube(0.0146, 0.0140, 0.10, 64, z0=-0.10)).t(x, 0, 0.55)
        m.part(f"plug_hole_{k + 1}", hole, "alu", pivot=(x, 0, 0.55))
    for k in range(4):
        x = -0.21 + k * 0.14
        ins, metal = spark_plug_mesh()
        m.part(f"plug_{k + 1}", ins.t(x, 0, 0.44), "ceramic", pivot=(x, 0, 0.44), joint=("prismatic", (0, 0, 1), 0, 0.2),
               extra=[(metal.t(x, 0, 0.44), "steel")])
    for k in range(4):
        x = -0.21 + k * 0.14
        c = merge(rbox(0.024, 0.028, 0.02, 0.004, 3), rbox(0.006, 0.01, 0.012, 0.001, 1).t(0, 0.018, 0.0))
        c.add(cable([(0, -0.015, 0), (0, -0.05, 0.01), (0.07, -0.08, 0.02)], 0.004))
        piv = (x + 0.025, 0, 0.605)
        m.part(f"connector_{k + 1}", c.t(*piv), "plastic_gry", pivot=piv, joint=("prismatic", (1, 0, 0), 0, 0.04))
    for nm, x in (("lift_eye_front", -0.30), ("lift_eye_rear", 0.30)):
        eye = merge(rbox(0.06, 0.008, 0.05, 0.004, 2).t(0, 0, 0.025),
                    torus(0.022, 0.007, 48, 16).r(90, 0, 0).t(0, 0, 0.065))
        m.part(nm, eye.t(x, 0.12, 0.48), "steel", pivot=(x, 0.12, 0.48))


def spark_plug_mesh(sooty=False):
    # standard 14 mm plug, axis +Z (terminal up), z=0 at electrode tip
    thread = cyl(0.007, 0.019, 64, z0=0.002,
                 rmod=lambda th, r, z: r - 0.0006 * (0.5 + 0.5 * math.sin(th + z / 0.00125 * TAU)) if r > 0.005 else r)
    hexb = ml.hexnut(0.016, 0.012).t(0, 0, 0.027)
    washer = tube(0.0095, 0.007, 0.0015, 48, z0=0.020)
    ins = lathe([(0, 0.033), (0.0062, 0.033), (0.0055, 0.045)] +
                [(0.0050 - 0.0006 * (k % 2), 0.045 + 0.003 * k) for k in range(9)] +
                [(0.0045, 0.075), (0.0035, 0.078), (0, 0.078)], 64)
    term = lathe([(0, 0.078), (0.002, 0.078), (0.002, 0.082), (0.0035, 0.083), (0.0035, 0.087), (0, 0.088)], 32)
    ground = merge(rbox(0.0015, 0.0025, 0.004, 0, 1).t(0.006, 0, 0.001), rbox(0.006, 0.0025, 0.0012, 0, 1).t(0.003, 0, -0.0006))
    centre = cyl(0.0012, 0.004, 24, z0=0.0)
    return ins, merge(thread, hexb, washer, term, ground, centre)


def cutaway_parts():
    ang = 30.0
    stroke, rod_len, bore = 0.086, 0.14, 0.081
    crank_r = stroke / 2
    a = math.radians(ang)
    pin_x = crank_r * math.sin(a)
    pin_z = crank_r * math.cos(a)
    piston_z = pin_z + math.sqrt(rod_len ** 2 - pin_x ** 2)
    return stroke, rod_len, bore, crank_r, pin_x, pin_z, piston_z


def piston_mesh(bore=0.081, h=0.06, crown_dish=0.003):
    r = bore / 2
    prof = [(0, -h * 0.15), (r * 0.80, -h * 0.15), (r * 0.995, h * 0.1)]
    prof += [(r * 0.995, h * 0.25), (r * 0.995, h * 0.62), (r, h * 0.66), (r, h * 0.98), (r * 0.96, h), (r * 0.5, h - crown_dish), (0, h - crown_dish)]
    p = lathe(prof, 96)
    # ring grooves
    def g(pnt):
        x, y, z = pnt
        rr = math.hypot(x, y)
        for zc in (h * 0.70, h * 0.80, h * 0.90):
            if abs(z - zc) < h * 0.02 and rr > r * 0.99:
                k = (r - 0.0015) / rr
                return (x * k, y * k, z)
        return pnt
    p = lathe([(0, -h * 0.15), (r * 0.80, -h * 0.15), (r * 0.995, h * 0.1)] +
              [(r * 0.995 if not any(abs(h * t - zc) < h * 0.02 for zc in (h * 0.7, h * 0.8, h * 0.9)) else r - 0.0015, h * t)
               for t in [0.25 + 0.01 * k for k in range(74)]] + [(r * 0.96, h), (r * 0.5, h - crown_dish), (0, h - crown_dish)], 96)
    boss = cyl(0.012, bore * 0.8, 48).r(90, 0, 0).t(0, 0, h * 0.25)
    return merge(p, boss)


def conrod_mesh(length=0.14, big_r=0.026, small_r=0.012):
    big = tube(big_r + 0.010, big_r, 0.022, 64).r(90, 0, 0)
    small = tube(small_r + 0.007, small_r * 0.75, 0.020, 48).r(90, 0, 0).t(0, 0, length)
    beam_secs = []
    for k in range(21):
        t = k / 20
        z = big_r + 0.004 + (length - small_r - 0.006 - big_r - 0.004) * t
        w = 0.028 - 0.010 * t
        loop = []
        # I-beam section in XY
        for (x, y) in [(-w / 2, -0.009), (w / 2, -0.009), (w / 2, -0.005), (0.003, -0.005), (0.003, 0.005), (w / 2, 0.005),
                       (w / 2, 0.009), (-w / 2, 0.009), (-w / 2, 0.005), (-0.003, 0.005), (-0.003, -0.005), (-w / 2, -0.005)]:
            loop.append((x, y, z))
        beam_secs.append(loop)
    beam = loft(beam_secs)
    cap_bolts = merge(*[ml.bolt(0.008, 0.04).r(180, 0, 0).t(s * (big_r + 0.006), 0, -big_r - 0.012) for s in (-1, 1)])
    return merge(big, small, beam, cap_bolts)


def crank_mesh(n_throws=1, spacing=0.09, throw=0.043, main_r=0.026, pin_r=0.024, phases=(0,)):
    """Crankshaft along Y."""
    out = ml.Mesh()
    web_poly = [(x, z) for x, z in ml.circle(0.055, 64)]
    for k in range(n_throws):
        y0 = (k - (n_throws - 1) / 2) * spacing
        ph = math.radians(phases[k % len(phases)])
        px, pz = throw * math.sin(ph), throw * math.cos(ph)
        out.add(cyl(pin_r, spacing * 0.32, 64).r(90, 0, 0).t(px, y0, pz))
        for s in (-1, 1):
            # counterweighted web: teardrop between main and pin
            poly = []
            for j in range(64):
                a = TAU * j / 64
                rr = 0.032 if math.cos(a - ph) > 0 else 0.065
                rr = 0.032 + (0.065 - 0.032) * (0.5 - 0.5 * math.cos(a - ph)) ** 1.5
                poly.append((rr * math.sin(a) + px * 0.5, rr * math.cos(a) + pz * 0.5))
            web = extrude(poly, 0.016).r(90, 0, 0).t(0, y0 + s * spacing * 0.24, 0)
            out.add(web)
        out.add(cyl(main_r, spacing * 0.30, 64).r(90, 0, 0).t(0, y0 + spacing * 0.5, 0))
    y_end = (n_throws / 2) * spacing
    out.add(cyl(main_r, spacing * 0.3, 64).r(90, 0, 0).t(0, -y_end, 0))
    out.add(cyl(0.020, 0.05, 48).r(90, 0, 0).t(0, -y_end - 0.04, 0))  # snout
    out.add(lathe([(0, 0), (0.06, 0), (0.06, 0.012), (0, 0.012)], 96).r(-90, 0, 0).t(0, y_end + 0.02, 0))  # flange
    return out


@model(11, "engine_cutaway_4stroke", "Enjin keratan 4 lejang satu silinder: piston, rod penyambung, aci engkol, injap masuk/ekzos dan aci sesondol.")
def engine_cutaway_4stroke(m):
    stroke, rod_len, bore, crank_r, pin_x, pin_z, piston_z = cutaway_parts()
    # half-section block (cut at y=0, showing interior toward -Y)
    def half_tube(ro, ri, h, z0, seg=96):
        prof = [(ri, z0), (ro, z0), (ro, z0 + h), (ri, z0 + h)]
        v, f = [], []
        msh = ml.Mesh()
        secs = []
        for k in range(seg // 2 + 1):
            a = math.pi * k / (seg // 2)
            secs.append([(r * math.cos(a), r * math.sin(a), z) for r, z in prof])
        return loft(secs)
    blk = merge(half_tube(0.07, bore / 2 + 0.001, 0.16, 0.05),
                half_tube(0.11, 0.075, 0.12, -0.08))
    # water jacket ribs & head half
    head = half_tube(0.075, 0.0, 0.06, 0.21, 96)
    blk.add(head)
    blk.add(rbox(0.20, 0.10, 0.02, 0.005, 2).t(0, 0.05, -0.09))
    m.part("block_cut", blk, "alu", mass=25)
    pz0 = piston_z - 0.06 * 0.25
    m.part("piston", piston_mesh(bore).t(0, 0, pz0), "alu", pivot=(0, 0, piston_z), joint=("prismatic", (0, 0, 1), -stroke, 0))
    rod = conrod_mesh(rod_len)
    rot = math.degrees(math.atan2(-pin_x, piston_z - pin_z))
    rod.r(0, rot, 0).t(pin_x, 0, pin_z)
    m.part("conrod", rod, "steel", pivot=(pin_x, 0, pin_z), parent="crank", joint=("continuous", (0, 1, 0)))
    m.part("crank", crank_mesh(1, 0.09, crank_r, phases=(30,)), "steel_dark", joint=("continuous", (0, 1, 0)))
    for nm, x, ang in (("valve_in", -0.018, 10), ("valve_ex", 0.018, -10)):
        v = merge(lathe([(0, 0), (0.016, 0), (0.016, 0.002), (0.004, 0.010), (0.0035, 0.10), (0.005, 0.102), (0.005, 0.106), (0, 0.106)], 64),
                  sweep(ml.helix(0.012, 0.006, 6, 32, 0.06), 0.0015, 10))
        v.r(0, ang, 0).t(x, 0, 0.212)
        m.part(nm, v, "steel", pivot=(x, 0, 0.212), joint=("prismatic", (math.sin(math.radians(ang)), 0, math.cos(math.radians(ang))), 0, 0.009))
    cam = ml.Mesh()
    lobe_poly = []
    for j in range(96):
        a = TAU * j / 96
        rr = 0.016 + 0.007 * max(0, math.cos(a)) ** 3
        lobe_poly.append((rr * math.cos(a), rr * math.sin(a)))
    for x, ph in ((-0.018, 0), (0.018, 110)):
        lobe = extrude(lobe_poly, 0.012).r(0, 0, ph).r(90, 0, 0).t(0, 0, 0)
        cam.add(lobe.t(0, -0.012 if x < 0 else 0.012, 0))
    cam.add(cyl(0.010, 0.12, 48).r(90, 0, 0))
    m.part("cam", cam.t(0, 0, 0.34), "steel_dark", pivot=(0, 0, 0.34), joint=("continuous", (0, 1, 0)))


@model(12, "v8_block", "Blok enjin V8 90 darjah (satu objek) dengan lubang silinder dan bos galas.")
def v8_block(m):
    blk = ml.Mesh()
    blk.add(rbox(0.60, 0.36, 0.22, 0.02, 3).t(0, 0, 0.11))  # crankcase
    for s in (-1, 1):
        bank = ml.Mesh()
        deck = ml.Mesh()
        for k in range(4):
            x = -0.21 + k * 0.14 + (0.025 if s > 0 else -0.025)
            deck.add(tube(0.068, 0.051, 0.24, 96, z0=-0.12).t(x, 0, 0))
        for yy in (-0.07, 0.07):
            deck.add(rbox(0.58, 0.012, 0.22, 0.004, 1).t(0, yy, -0.01))
        deck.add(merge(*[cyl(0.006, 0.01, 12, z0=0.12).t(-0.26 + i * 0.065, sy * 0.082, 0) for i in range(9) for sy in (-1, 1)]))
        bank.add(deck.t(0, 0, 0.12))
        bank.r(s * 45, 0, 0).t(0, s * 0.12, 0.25)
        blk.add(bank)
    for k in range(5):
        blk.add(cyl(0.05, 0.02, 64).r(0, 90, 0).t(-0.28 + k * 0.14, 0, 0.06))
    blk.add(rbox(0.02, 0.50, 0.30, 0.008, 2).t(-0.30, 0, 0.20))
    blk.add(rbox(0.02, 0.50, 0.30, 0.008, 2).t(0.30, 0, 0.20))
    m.part("v8_block", blk, "cast_iron", mass=95)


@model(13, "crankshaft", "Aci engkol 4 silinder (satu objek), sudut engkol 0-180-180-0.")
def crankshaft(m):
    m.part("crankshaft", crank_mesh(4, 0.095, 0.043, phases=(0, 180, 180, 0)), "steel", mass=14)


@model(14, "piston_conrod", "Set piston dan rod penyambung: piston, conrod, pin gudgeon, gelang piston.")
def piston_conrod(m):
    h = 0.06
    m.part("piston", piston_mesh(0.081, h).t(0, 0, 0.14 - h * 0.25), "alu", pivot=(0, 0, 0.14))
    m.part("conrod", conrod_mesh(0.14), "steel", pivot=(0, 0, 0), joint=("revolute", (0, 1, 0), -20, 20), mass=0.55)
    m.part("pin", tube(0.0115, 0.0075, 0.065, 64).r(90, 0, 0).t(0, 0, 0.14), "chrome", pivot=(0, 0, 0.14))
    rings = ml.Mesh()
    for k, zc in enumerate((0.70, 0.80, 0.90)):
        r = tube(0.0405, 0.0375, 0.0015, 128, z0=-0.00075)
        gap = math.radians(15 + k * 120)
        r.map(lambda p: p)
        rings.add(r.t(0, 0, 0.14 - h * 0.25 + h * zc))
    m.part("rings", rings, "steel_dark", pivot=(0, 0, 0.14 - h * 0.25 + h * 0.8))


@model(15, "engine_stand", "Dirian enjin berputar 360 darjah dengan kastor (satu objek).")
def engine_stand(m):
    s = ml.Mesh()
    sq = 0.05
    s.add(rbox(1.0, sq, sq, 0.004, 2).t(0, 0, 0.08))
    s.add(rbox(sq, 0.8, sq, 0.004, 2).t(-0.45, 0, 0.08))
    s.add(rbox(sq, 0.8, sq, 0.004, 2).t(0.30, 0, 0.08))
    s.add(rbox(sq, sq, 0.85, 0.004, 2).t(-0.45, 0, 0.53))
    s.add(rbox(0.25, 0.04, 0.04, 0.004, 2).r(0, -45, 0).t(-0.36, 0, 0.18))
    s.add(cyl(0.035, 0.18, 48).r(0, 90, 0).t(-0.34, 0, 0.90))
    s.add(tube(0.045, 0.036, 0.16, 48).r(0, 90, 0).t(-0.39, 0, 0.90))
    plate = cyl(0.07, 0.012, 64).r(0, 90, 0).t(-0.24, 0, 0.90)
    for a in range(0, 360, 90):
        arm = rbox(0.012, 0.28, 0.035, 0.004, 2).t(0, 0.14, 0).r(a + 45, 0, 0).t(-0.22, 0, 0.90)
        s.add(arm)
        s.add(cyl(0.006, 0.05, 16).r(0, 90, 0).t(-0.21, 0.27 * math.cos(math.radians(a + 45 + 90)), 0.90 + 0.27 * math.sin(math.radians(a + 45 + 90))))
    s.add(plate)
    s.add(cyl(0.012, 0.25, 24).r(90, 0, 0).t(-0.35, 0, 1.0))
    for x, y in ((-0.45, 0.38), (-0.45, -0.38), (0.30, 0.38), (0.30, -0.38), (0.47, 0)):
        s.add(cyl(0.04, 0.025, 48).r(90, 0, 0).t(x, y, 0.04))
        s.add(rbox(0.05, 0.04, 0.03, 0.004, 2).t(x, y, 0.07))
    m.part("engine_stand", s, "paint_red", mass=32)


@model(16, "car_battery", "Bateri kereta 12V NS60: bekas, terminal positif/negatif dan penutup terminal positif.")
def car_battery(m):
    case = rbox(0.238, 0.129, 0.200, 0.006, 4).t(0, 0, 0.100)
    lid = rbox(0.240, 0.131, 0.025, 0.006, 4).t(0, 0, 0.210)
    for k in range(6):
        lid.add(cyl(0.008, 0.004, 32).t(-0.09 + k * 0.036, 0, 0.224))
    handle = sweep(ml.bezier([(-0.08, 0.06, 0.20), (-0.05, 0.06, 0.24), (0.05, 0.06, 0.24), (0.08, 0.06, 0.20)], 40), 0.005)
    m.part("case", case, "plastic_blk", mass=14, extra=[(lid, "plastic_gry"), (handle, "plastic_blk")])
    for nm, x, mat in (("term_pos", 0.085, "brass"), ("term_neg", -0.085, "steel_dark")):
        post = lathe([(0, 0.222), (0.010, 0.222), (0.0095 if nm == "term_pos" else 0.0085, 0.242), (0, 0.242)], 48)
        clamp = merge(tube(0.016, 0.011, 0.014, 48, z0=0.226), rbox(0.03, 0.012, 0.014, 0.003, 2).t(0.028, 0, 0.233),
                      ml.bolt(0.006, 0.02).r(90, 0, 0).t(0.03, 0.01, 0.233))
        m.part(nm, merge(post, clamp).t(x, 0.035, 0), "brass" if nm == "term_pos" else "steel", pivot=(x, 0.035, 0.222))
    cov = lathe([(0, 0.0), (0.022, 0.0), (0.022, 0.015), (0.016, 0.03), (0, 0.032)], 48)
    cov.add(rbox(0.04, 0.012, 0.01, 0.003, 2).t(0.02, 0, 0.005))
    m.part("cover_pos", cov.t(0.085, 0.035, 0.224), "plastic_red", pivot=(0.085, 0.035, 0.224),
           joint=("revolute", (0, 1, 0), -110, 0))


@model(17, "wheel_assembly", "Roda lengkap 205/55R16: tayar, rim aloi dan 5 nat roda boleh ditanggal.")
def wheel_assembly(m):
    m.part("tyre", tyre(WR, 0.205, WRIM).t(0, 0, WR), "rubber", mass=9, pivot=(0, 0, WR))
    m.part("rim", rim(WRIM * 0.98, 0.17).t(0, 0, WR), "alu", mass=8, pivot=(0, 0, WR))
    for k in range(5):
        a = TAU * k / 5 + math.pi / 2
        x, z = 0.0575 * math.cos(a), WR + 0.0575 * math.sin(a)
        nut = lug_nut().r(-90, 0, 0).t(x, 0.0638, z)
        m.part(f"nut_{k + 1}", nut, "chrome", pivot=(x, 0.0638, z), joint=("prismatic", (0, 1, 0), 0, 0.05))


@model(18, "tyre_worn", "Tayar haus (bunga tayar hampir rata, bahu haus) dengan rim keluli.")
def tyre_worn(m):
    t = tyre(WR - 0.004, 0.205, WRIM, worn=0.85)
    # shoulder wear
    t.map(lambda p: (p[0], p[1], p[2]) if abs(p[1]) < 0.06 else (p[0] * 0.995, p[1], p[2] * 0.995))
    m.part("tyre", t.t(0, 0, WR), "rubber", mass=8.5, pivot=(0, 0, WR))
    steel_rim = lathe([(WRIM * 0.92, -0.085), (WRIM * 1.03, -0.085), (WRIM, -0.07), (WRIM * 0.9, -0.05),
                       (WRIM * 0.88, 0.04), (WRIM, 0.07), (WRIM * 1.03, 0.085), (WRIM * 0.92, 0.085)], 96, closed=True)
    disc = lathe([(0.03, 0.03), (WRIM * 0.88, 0.0), (WRIM * 0.88, 0.006), (0.03, 0.036)], 96, closed=True)
    holes = merge(*[tube(0.013, 0.007, 0.006, 24).t(0.0575 * math.cos(TAU * k / 5), 0.0575 * math.sin(TAU * k / 5), 0.033) for k in range(5)])
    m.part("rim", merge(steel_rim, disc, holes).r(-90, 0, 0).t(0, 0, WR), "steel_dark", mass=9, pivot=(0, 0, WR))
