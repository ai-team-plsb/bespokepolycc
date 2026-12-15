"""Aircond (#70-#87)."""
import math

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box, cone
from common import gauge_body, gauge_ticks, needle, knob, cable, screw_head, push_button, rocker, fins
from registry import model
from cat_electrical import enclosure, screw_cap

TAU = math.tau


def service_valve(r=0.012):
    body = merge(rbox(0.035, 0.03, 0.04, 0.004, 2), cyl(r, 0.03, 32).r(0, 90, 0).t(0.03, 0, 0),
                 ml.hexnut(0.024, 0.012).r(0, 90, 0).t(0.05, 0, 0), cyl(0.006, 0.02, 24).r(90, 0, 0).t(0, -0.022, 0.01))
    return body


def valve_cap(af=0.019):
    return merge(ml.hexnut(af, 0.018, 0.0), lathe([(0, 0.009), (af * 0.45, 0.009), (af * 0.4, 0.014), (0, 0.014)], 24))


def ac_outdoor_build(m, s=1.0, fans=1):
    W, D, H = 0.78 * s, 0.29 * s, 0.54 * s * (1.0 if fans == 1 else 1.55)
    shell = ml.Mesh()
    shell.add(rbox(W, D, 0.02, 0.003, 1).t(0, 0, 0.01 + 0.03))
    shell.add(rbox(W, D, 0.02, 0.003, 1).t(0, 0, H + 0.03))
    for sx in (-1, 1):
        shell.add(rbox(0.015, D, H, 0.003, 1).t(sx * W / 2, 0, H / 2 + 0.03))
    shell.add(rbox(W, 0.012, H, 0.003, 1).t(0, -D / 2, H / 2 + 0.03).map(lambda p: p))
    feet = merge(*[rbox(0.06, D + 0.04, 0.03, 0.004, 2).t(sx * W * 0.35, 0, 0.015) for sx in (-1, 1)])
    side_cover = rbox(0.12 * s, 0.06, 0.20 * s, 0.006, 2).t(W / 2 - 0.08 * s, D / 2 + 0.01, 0.23 * s)
    # condenser coil fins visible at rear and left (as dense plates)
    coil = fins(W - 0.04, H - 0.04, 0.018, int(160 * s), 0.0005).t(0, D / 2 - 0.02, H / 2 + 0.03)
    m.part("casing", shell, "paint_white", mass=32 * s * s * fans,
           extra=[(feet, "paint_grey"), (side_cover, "paint_white"), (coil, "alu")])
    gr = ml.Mesh()
    fan_centres = []
    for k in range(fans):
        cz = 0.03 + (H / 2 if fans == 1 else H * (0.27 + 0.48 * k))
        cx = -0.08 * s
        fan_centres.append((cx, cz))
        R = 0.22 * s
        for i in range(1, 9):
            gr.add(torus(R * i / 8, 0.0018, 96, 8).r(90, 0, 0).t(cx, -D / 2 - 0.012, cz))
        for a in range(0, 180, 30):
            gr.add(rbox(2 * R, 0.003, 0.004, 0.001, 1).r(0, a, 0).t(cx, -D / 2 - 0.012, cz))
        gr.add(cyl(0.03 * s, 0.004, 32).r(90, 0, 0).t(cx, -D / 2 - 0.012, cz))
    m.part("grille", gr, "plastic_gry", pivot=(fan_centres[0][0], -D / 2 - 0.012, fan_centres[0][1]))
    for k, (cx, cz) in enumerate(fan_centres):
        f = merge(fan_blades(0.04 * s, 0.205 * s, 3, 0.16 * s, 0.003, 25), cyl(0.045 * s, 0.05, 48)).r(90, 0, 0).t(cx, -D / 2 + 0.05, cz)
        nm = "fan" if k == 0 else f"fan_{k + 1}"
        m.part(nm, f, "plastic_gry", pivot=(cx, -D / 2 + 0.05, cz), joint=("continuous", (0, 1, 0)))
    vx = W / 2 + 0.035
    for nm, z, cap in (("valve_low", 0.08 * s, "cap_low"), ("valve_high", 0.14 * s, "cap_high")):
        p = (vx, D / 2 - 0.04, z)
        m.part(nm, service_valve(0.012 if "low" in nm else 0.008).t(*p), "brass", pivot=p)
        cp = (p[0], p[1] - 0.022, p[2] + 0.01)
        m.part(cap, valve_cap(0.019 if "low" in nm else 0.014).r(90, 0, 0).t(*cp), "brass", pivot=cp, parent=nm,
               joint=("revolute", (0, -1, 0), 0, 1080))
    for nm, z, r in (("pipe_suction", 0.08 * s, 0.0063), ("pipe_liquid", 0.14 * s, 0.0032)):
        start = (vx + 0.06, D / 2 - 0.04, z)
        path = ml.bezier([start, (vx + 0.16, D / 2 - 0.04, z), (vx + 0.20, D / 2 + 0.05, z + 0.1), (vx + 0.20, D / 2 + 0.2, z + 0.6)], 60)
        p = sweep(path, r, 24)
        extra = []
        if nm == "pipe_suction":
            extra = [(sweep(path[8:], r + 0.009, 24), "foam_blk")]
        m.part(nm, p, "copper", pivot=start, extra=extra)


def fan_blades(r_hub, r_tip, n, chord, thick, twist):
    return ml.fan_blades(r_hub, r_tip, n, chord, thick, twist, 20)


@model(70, "ac_outdoor", "Unit luar (kondenser) aircond 1.5 HP: kasing, gril, kipas, injap servis rendah/tinggi, penutup injap, paip sedutan dan cecair.")
def ac_outdoor(m):
    ac_outdoor_build(m, 1.0)


@model(71, "ac_outdoor_1hp", "Unit luar aircond 1.0 HP (saiz kecil, struktur sama dengan ac_outdoor).")
def ac_outdoor_1hp(m):
    ac_outdoor_build(m, 0.85)


@model(72, "ac_outdoor_multi", "Unit luar aircond multi-split 3.0 HP (saiz besar, struktur sama dengan ac_outdoor).")
def ac_outdoor_multi(m):
    ac_outdoor_build(m, 1.25)


@model(73, "ac_rooftop", "Unit bumbung (rooftop package) 10 TR: kasing dan kipas atas.")
def ac_rooftop(m):
    W, D, H = 2.2, 1.2, 1.0
    shell = rbox(W, D, H, 0.02, 2).t(0, 0, H / 2 + 0.1)
    louvres = merge(*[rbox(0.8, 0.01, 0.025, 0.003, 1).r(30, 0, 0).t(0.5, -D / 2 - 0.006, 0.25 + k * 0.04) for k in range(18)])
    base = merge(*[rbox(W + 0.1, 0.1, 0.1, 0.005, 1).t(0, y, 0.05) for y in (-D / 2 + 0.05, D / 2 - 0.05)])
    shroud = merge(tube(0.42, 0.40, 0.12, 96, z0=H + 0.1), tube(0.42, 0.40, 0.12, 96, z0=H + 0.1).t(0, 0, 0))
    guard = merge(*[torus(0.4 * i / 6, 0.004, 96, 8).t(0, 0, H + 0.22) for i in range(1, 7)])
    m.part("casing", shell, "paint_grey", mass=450,
           extra=[(louvres, "paint_grey"), (base, "steel_dark"), (merge(shroud.t(-0.5, 0, 0), guard.t(-0.5, 0, 0)), "paint_grey")])
    fp = (-0.5, 0, H + 0.16)
    f = merge(ml.fan_blades(0.06, 0.38, 4, 0.16, 0.004, 25, 20), cyl(0.07, 0.06, 48), cyl(0.09, 0.12, 48, z0=-0.13))
    m.part("fan_top", f.t(*fp), "steel_dark", pivot=fp, joint=("continuous", (0, 0, 1)))


@model(74, "ac_indoor", "Unit dalam aircond split dinding: badan, panel hadapan, penapis kiri/kanan, flap, blower dan paparan.")
def ac_indoor(m):
    W, D, H = 0.80, 0.20, 0.28
    def sect(x):
        loop = []
        for k in range(48):
            a = TAU * k / 48
            y = D / 2 * math.cos(a)
            z = H / 2 * math.sin(a)
            # flat back, rounded front
            if y > 0:
                y = D / 2 * (abs(math.cos(a)) ** 0.25) * math.copysign(1, math.cos(a))
            z = H / 2 * (abs(math.sin(a)) ** 0.4) * math.copysign(1, math.sin(a))
            loop.append((x, -y, z + H / 2))
        return loop
    body = loft([sect(-W / 2 + W * k / 4) for k in range(5)])
    # open bottom outlet suggestion: dark recess
    outlet = rbox(W - 0.08, 0.06, 0.004, 0.01, 2).t(0, -0.03, 0.002)
    m.part("body", body, "plastic_wht", mass=9, extra=[(outlet, "plastic_blk")])
    fp = (0, -D / 2 - 0.004, H - 0.02)
    secs = []
    for k in range(31):
        x = -W / 2 + 0.01 + (W - 0.02) * k / 30
        loop = [(x, -D / 2 - 0.004 + y, z) for y, z in [(-0.006, H - 0.01), (0.0, H - 0.01), (0.002, H * 0.55), (-0.004, 0.06), (-0.010, 0.06), (-0.012, H * 0.55)]]
        secs.append(loop)
    panel = loft(secs)
    m.part("front_panel", panel, "plastic_wht", pivot=fp, joint=("revolute", (1, 0, 0), -70, 0))
    for nm, x in (("filter_l", -0.19), ("filter_r", 0.19)):
        f = filter_mesh(0.36, 0.22, x=x)
        m.part(nm, f, "filter_mesh", pivot=(x, -D / 2 + 0.02, H - 0.03), joint=("prismatic", (0, 0, 1), 0, 0.25))
    flp = (0, -D / 2 + 0.03, 0.03)
    secs = []
    for k in range(31):
        x = -W / 2 + 0.05 + (W - 0.1) * k / 30
        secs.append([(x, y, z) for y, z in ml.superellipse(0.07, 0.004, 2.5, 24)])
    flap = loft(secs).r(20, 0, 0).t(flp[0], flp[1] - 0.03, flp[2])
    m.part("flap", flap, "plastic_wht", pivot=flp, joint=("revolute", (1, 0, 0), 0, 75))
    bp = (0, -0.01, 0.09)
    blow = ml.Mesh()
    for k in range(40):
        a = TAU * k / 40
        blade = box(W - 0.12, 0.002, 0.016).r(0, 0, 0).t(0, 0, 0.032).r(math.degrees(a), 0, 0)
        blade = box(W - 0.12, 0.016, 0.0015).t(0, 0.032, 0).r(math.degrees(a) + 20, 0, 0)
        blow.add(blade)
    for x in (-W / 2 + 0.06, 0.0, W / 2 - 0.06):
        blow.add(cyl(0.045, 0.004, 64).r(0, 90, 0).t(x, 0, 0))
    blow.add(cyl(0.006, W - 0.1, 16).r(0, 90, 0))
    m.part("blower", blow.t(*bp), "plastic_gry", pivot=bp, joint=("continuous", (1, 0, 0)))
    dp = (W / 2 - 0.12, -D / 2 - 0.009, 0.08)
    disp = rbox(0.05, 0.003, 0.016, 0.003, 2).t(*dp)
    digits = merge(*[box(0.004, 0.0005, 0.008).t(dp[0] - 0.008 + k * 0.008, dp[1] - 0.0018, dp[2]) for k in range(2)],
                   cyl(0.0015, 0.001, 12).r(90, 0, 0).t(dp[0] + 0.015, dp[1] - 0.0018, dp[2]))
    m.part("display", disp, "plastic_blk", pivot=dp, extra=[(digits, "led_blue")])


def filter_mesh(w=0.36, h=0.22, x=0.0, dirty=False):
    """Indoor-unit mesh filter: frame + fine grid, lies near the front, tilted."""
    frame = merge(box(w, 0.004, 0.012).t(0, 0, h / 2), box(w, 0.004, 0.012).t(0, 0, -h / 2),
                  box(0.012, 0.004, h).t(-w / 2, 0, 0), box(0.012, 0.004, h).t(w / 2, 0, 0),
                  box(0.004, 0.004, h).t(0, 0, 0), rbox(0.03, 0.012, 0.012, 0.004, 2).t(0, -0.004, h / 2 + 0.008))
    grid = ml.Mesh()
    for k in range(1, 60):
        grid.add(box(0.0006, 0.0015, h).t(-w / 2 + k * w / 60, 0, 0))
    for k in range(1, 36):
        grid.add(box(w, 0.0015, 0.0006).t(0, 0, -h / 2 + k * h / 36))
    out = merge(frame, grid)
    if dirty:
        import random
        rnd = random.Random(7)
        for _ in range(90):
            out.add(ml.ellipsoid(rnd.uniform(0.006, 0.02), 0.002, rnd.uniform(0.004, 0.012), 10).t(rnd.uniform(-w / 2, w / 2), -0.001, rnd.uniform(-h / 2, h / 2)))
    return out.r(-15, 0, 0).t(x, -0.08, 0.15)


@model(75, "filter_dirty", "Penapis unit dalam aircond kotor berdebu (satu objek).")
def filter_dirty(m):
    f = filter_mesh(dirty=True).t(0, 0.08, -0.15)
    m.part("filter_dirty", f, "filter_dirty", mass=0.08)


@model(76, "filter_clean", "Penapis unit dalam aircond bersih (satu objek).")
def filter_clean(m):
    m.part("filter_clean", filter_mesh().t(0, 0.08, -0.15), "filter_mesh", mass=0.07)


@model(77, "manifold_gauge", "Set tolok manifold R410A: badan, tolok/jarum rendah dan tinggi, tombol rendah/tinggi, port rendah/tengah/tinggi.")
def manifold_gauge(m):
    body = merge(rbox(0.16, 0.04, 0.05, 0.008, 3).t(0, 0, 0), cyl(0.012, 0.03, 32).r(90, 0, 0).t(0, 0, 0.035))
    sight = merge(cyl(0.012, 0.004, 32).r(90, 0, 0).t(0, -0.022, 0))
    hook = sweep(ml.bezier([(0, 0, 0.05), (0, 0, 0.09), (0.02, 0, 0.11), (0.035, 0, 0.09)], 30), 0.0025, 10)
    m.part("body", body, "alu", mass=1.6, extra=[(sight, "lens_clear"), (hook, "steel")])
    for side, sx, col in (("low", -1, "plastic_blu"), ("high", 1, "plastic_red")):
        gp = (sx * 0.055, 0, 0.085)
        g = merge(gauge_body(0.04, 0.03).r(90, 0, 0), cyl(0.008, 0.03, 24).t(0, 0, -0.045)).t(*gp)
        face = cyl(0.037, 0.001, 96).r(90, 0, 0).t(gp[0], gp[1] - 0.028, gp[2])
        ticks = gauge_ticks(0.04, 0.0).r(0, 0, -90).r(90, 0, 0).t(gp[0], gp[1] - 0.0295, gp[2])
        boot = tube(0.045, 0.040, 0.034, 96).r(90, 0, 0).t(gp[0], gp[1] - 0.012, gp[2])
        m.part(f"gauge_{side}", g, "chrome", pivot=gp, extra=[(face, "plastic_wht"), (ticks, "plastic_blk"), (boot, col)])
        np_ = (gp[0], gp[1] - 0.031, gp[2])
        n = needle(0.033, 0).r(90, 0, 0).r(0, 135, 0).t(*np_)
        m.part(f"needle_{side}", n, "plastic_red", pivot=np_, parent=f"gauge_{side}", joint=("revolute", (0, -1, 0), 0, 270))
        kp = (sx * 0.08, 0, 0)
        k = merge(cyl(0.005, 0.015, 16).r(0, 90, 0).t(sx * 0.0075, 0, 0), knob(0.02, 0.02, 20).r(0, sx * 90, 0).t(sx * 0.015, 0, 0)).t(*kp)
        m.part(f"knob_{side}", k, col, pivot=kp, joint=("revolute", (sx, 0, 0), 0, 1440))
    for nm, x in (("port_low", -0.05), ("port_mid", 0.0), ("port_high", 0.05)):
        p = (x, 0, -0.025)
        port = merge(cyl(0.006, 0.015, 32, z0=-0.015, rmod=lambda th, r, z: r - 0.0004 * (0.5 + 0.5 * math.sin(th + z / 0.0011 * TAU))),
                     ml.hexnut(0.012, 0.006).t(0, 0, -0.003)).t(*p)
        m.part(nm, port, "brass", pivot=p)


@model(78, "hose_coupler", "Penyambung hos cas refrigeran 1/4\" SAE: biru, merah dan kuning.")
def hose_coupler(m):
    for k, (nm, mat) in enumerate((("coupler_blue", "plastic_blu"), ("coupler_red", "plastic_red"), ("coupler_yellow", "plastic_yel"))):
        x = (k - 1) * 0.05
        nut = lathe([(0.004, 0), (0.0095, 0), (0.0095, 0.018), (0.004, 0.018)], 48,
                    lambda th, r, z: r * (1 - 0.06 * (math.cos(th * 12) > 0.5)) if r > 0.009 else r, closed=True)
        boot = lathe([(0.004, 0.018), (0.0085, 0.018), (0.0075, 0.045), (0.0065, 0.05), (0.004, 0.05)], 48, closed=True)
        hose = sweep(ml.bezier([(0, 0, 0.05), (0, 0, 0.12), (0.02, 0.03, 0.2), (0.0, 0.06, 0.28)], 40), 0.0062, 20)
        ferrule = tube(0.0072, 0.006, 0.02, 48, z0=0.04)
        g = merge(nut, boot, hose).r(180, 0, 0).t(x, 0, 0.30)
        m.part(nm, g, mat, pivot=(x, 0, 0.30), extra=[(ferrule.r(180, 0, 0).t(x, 0, 0.30), "brass")],
               joint=None if k == 0 else ("revolute", (0, 0, 1), -180, 180))


@model(79, "r410a_cylinder", "Silinder refrigeran R410A 11.3 kg: tangki dan tombol injap.")
def r410a_cylinder(m):
    R, H = 0.13, 0.42
    prof = [(0, 0.0), (R - 0.01, 0.0), (R, 0.015), (R, 0.03)] + [(R, 0.03 + (H - 0.12) * k / 40) for k in range(41)]
    prof += [(R * math.cos(math.radians(a)), H - 0.09 + 0.09 * math.sin(math.radians(a))) for a in range(10, 90, 8)] + [(0.025, H), (0, H)]
    tank = lathe(prof, 128)
    collar = merge(lathe([(0.10, H - 0.05), (0.11, H - 0.04), (0.11, H + 0.10), (0.10, H + 0.10), (0.10, H - 0.04)], 96, closed=True))
    for a in (0, 180):
        collar.add(box(0.06, 0.03, 0.06).t(0.0, 0.0, 0).r(0, 0, a))
    holes = merge(*[rbox(0.008, 0.07, 0.035, 0.008, 3).t(s * 0.105, 0, H + 0.06) for s in (-1, 1)])
    label = tube(R + 0.001, R, 0.18, 128, z0=0.12)
    valve = merge(cyl(0.012, 0.05, 32, z0=H), rbox(0.03, 0.03, 0.03, 0.004, 2).t(0, 0, H + 0.05),
                  cyl(0.007, 0.03, 24).r(0, 90, 0).t(0.025, 0, H + 0.05))
    m.part("tank", tank, "paint_white", mass=13, extra=[(collar, "paint_white"), (label, "paint_red"), (valve, "brass")])
    kp = (0, 0, H + 0.065)
    k = merge(cyl(0.004, 0.02, 16, z0=0), lathe([(0, 0.015), (0.025, 0.015), (0.025, 0.028), (0, 0.028)], 48,
                                                   lambda th, r, z: r * (1 - 0.15 * (math.cos(th * 5) > 0.5)) if r > 0.02 else r))
    m.part("valve_knob", k.t(*kp), "plastic_blu", pivot=kp, joint=("revolute", (0, 0, 1), 0, 1080))


@model(80, "isolator_switch", "Suis pemencil luar 2 kutub 32 A IP65 untuk unit luar aircond: kotak dan tuil.")
def isolator_switch(m):
    W, H, D = 0.09, 0.13, 0.08
    shell, gl = enclosure(W, H, D)
    m.part("box", shell, "plastic_gry", mass=0.4, extra=[(gl, "plastic_blk")])
    lp = (0, -D / 2, 0.075)
    lv = merge(cyl(0.022, 0.006, 48).r(90, 0, 0).t(0, -0.003, 0), rbox(0.016, 0.02, 0.05, 0.006, 4).t(0, -0.014, 0))
    m.part("lever", lv.t(*lp), "plastic_red", pivot=lp, joint=("revolute", (0, 1, 0), 0, 90),
           extra=[(cyl(0.025, 0.002, 48).r(90, 0, 0).t(lp[0], lp[1] + 0.0005, lp[2]), "plastic_yel")])


@model(81, "remote_ac", "Alat kawalan jauh aircond: badan, butang kuasa, butang mod dan skrin.")
def remote_ac(m):
    secs = []
    for k in range(41):
        y = -0.075 + 0.15 * k / 40
        w = 0.05 - 0.006 * (abs(y) / 0.075) ** 2
        t = 0.018 - 0.004 * ((y + 0.075) / 0.15)
        secs.append([(x, y, z + t / 2) for x, z in ml.superellipse(w, t, 3.2, 48)])
    body = loft(secs)
    small = merge(*[rbox(0.008, 0.006, 0.002, 0.002, 2).t(-0.014 + i * 0.014, -0.045 + j * 0.012, 0.0165) for i in range(3) for j in range(2)])
    window = rbox(0.016, 0.004, 0.006, 0.002, 2).t(0, 0.076, 0.009)
    m.part("body", body, "plastic_wht", mass=0.09, extra=[(small, "plastic_gry"), (window, "plastic_blk")])
    bp = (0.012, -0.005, 0.0175)
    m.part("btn_power", push_button(0.0055, 0.0025, 32).t(*bp), "plastic_red", pivot=bp, joint=("prismatic", (0, 0, 1), -0.0015, 0))
    mp = (-0.012, -0.005, 0.0175)
    m.part("btn_mode", rbox(0.012, 0.007, 0.0025, 0.0025, 3).t(mp[0], mp[1], mp[2] + 0.00125), "plastic_gry", pivot=mp,
           joint=("prismatic", (0, 0, 1), -0.0015, 0))
    sp = (0, 0.035, 0.0165)
    scr = rbox(0.036, 0.03, 0.001, 0.002, 1).t(*sp)
    segs = merge(*[box(0.006, 0.0012, 0.0002).t(sp[0] - 0.006 + i * 0.012, sp[1] + sy, sp[2] + 0.0006) for i in range(2) for sy in (-0.007, 0, 0.007)])
    m.part("screen", scr, "lcd", pivot=sp, extra=[(segs, "plastic_blk")])


@model(82, "ppe_set", "Set PPE: cermin mata keselamatan, sarung tangan dan cermin mata hitam.")
def ppe_set(m):
    def spectacles(lens_w=0.055, lens_h=0.04, wrap=True):
        lens = ml.Mesh()
        frame = ml.Mesh()
        for s in (-1, 1):
            poly = [(x * lens_w / 2, y * lens_h / 2) for x, y in [(math.cos(a), math.sin(a) * (0.85 if math.sin(a) < 0 else 1)) for a in [TAU * k / 48 for k in range(48)]]]
            l = extrude(poly, 0.002).r(90, 0, 0)
            if wrap:
                l.map(lambda p: (p[0], p[1] + 0.12 * (p[0]) ** 2 * 20, p[2]))
            lens.add(l.t(s * (lens_w / 2 + 0.008), 0, 0))
            ring = sweep([(s * (lens_w / 2 + 0.008) + lens_w / 2 * math.cos(a), 0.0, lens_h / 2 * math.sin(a)) for a in [TAU * k / 48 for k in range(48)]], 0.0018, 8, closed=True)
            frame.add(ring)
            frame.add(sweep(ml.bezier([(s * (lens_w + 0.012), 0.0, 0.01), (s * (lens_w + 0.016), 0.06, 0.012), (s * (lens_w + 0.016), 0.13, 0.005), (s * (lens_w + 0.01), 0.15, -0.02)], 30), 0.0022, 8))
        frame.add(sweep(ml.bezier([(-0.008, 0, 0.008), (0, -0.002, 0.012), (0.008, 0, 0.008)], 12), 0.002, 8))
        return lens, frame
    lens, frame = spectacles()
    m.part("goggles", lens, "lens_clear", mass=0.04, extra=[(frame, "plastic_blu"),
           (merge(*[rbox(0.012, 0.03, 0.035, 0.004, 2).t(s * 0.072, 0.012, 0) for s in (-1, 1)]), "lens_clear")])
    gp = (0.25, 0, 0)
    glove = ml.Mesh()
    palm = ml.ellipsoid(0.045, 0.015, 0.055, 32).t(0, 0, 0.0)
    cuff = lathe([(0.035, -0.12), (0.042, -0.12), (0.04, -0.04), (0.033, -0.04)], 48, closed=True).s(1, 0.5, 1)
    glove.add(palm, cuff, ml.ellipsoid(0.04, 0.016, 0.04, 24).t(0, 0, -0.045))
    for k, (dx, L) in enumerate(((-0.03, 0.065), (-0.01, 0.08), (0.01, 0.075), (0.03, 0.06))):
        glove.add(ml.capsule(0.0095, L, 24).t(dx, 0, 0.05 + L / 2 - 0.01))
    glove.add(ml.capsule(0.011, 0.065, 24).r(0, 50, 0).t(-0.055, 0, 0.0))
    m.part("gloves", glove.t(*gp), "plastic_org", pivot=gp, extra=[(glove.copy().s(-1, 1, 1).t(0.12 + 2 * gp[0] - 2 * gp[0], 0, 0).t(0.12, 0, 0), "plastic_org")])
    sp = (-0.22, 0, 0)
    l2, f2 = spectacles(0.058, 0.042, False)
    m.part("sunglasses", l2.t(*sp), "plastic_blk", pivot=sp, extra=[(f2.t(*sp), "steel_dark")])


@model(83, "wall_bracket", "Pendakap dinding unit luar aircond: pendakap kiri, kanan dan rel melintang.")
def wall_bracket(m):
    def bracket():
        b = ml.Mesh()
        L = 0.45
        b.add(rbox(0.04, 0.04, 0.44, 0.002, 1).t(0, -0.02, 0.22))
        b.add(rbox(0.04, L, 0.04, 0.002, 1).t(0, -L / 2, 0.42))
        y0, z0, y1, z1 = -0.03, 0.06, -0.38, 0.40
        ln = math.hypot(y1 - y0, z1 - z0)
        ang = math.degrees(math.atan2(z1 - z0, y1 - y0))
        b.add(rbox(0.035, ln, 0.035, 0.002, 1).r(ang - 180, 0, 0).t(0, (y0 + y1) / 2, (z0 + z1) / 2))
        for z in (0.05, 0.35):
            b.add(merge(ml.hexnut(0.017, 0.01), tube(0.015, 0.006, 0.002, 24).t(0, 0, -0.006)).r(90, 0, 0).t(0, 0.0, z))
        return b
    for nm, x in (("bracket_l", 0.25), ("bracket_r", -0.25)):
        m.part(nm, bracket().t(x, 0, 0), "paint_white", pivot=(x, 0, 0), mass=2.2)
    rail = merge(rbox(0.65, 0.03, 0.03, 0.002, 1).t(0, -0.30, 0.455),
                 *[merge(*[cyl(0.006, 0.03, 16).t(x + s * 0.04, -0.30, 0.45) for s in (-1, 1)]) for x in (-0.25, 0.25)],
                 *[lathe([(0.003, 0), (0.025, 0), (0.025, 0.015), (0.003, 0.015)], 32, closed=True).t(x, -0.30, 0.45) for x in (-0.25, 0.25)])
    m.part("rail", rail.t(0, 0, 0.02), "paint_white", pivot=(0, -0.30, 0.455))


@model(84, "copper_pipe_set", "Set paip kuprum 3 m: paip gas 1/2\", paip cecair 1/4\", penebat dan 2 nat flare.")
def copper_pipe_set(m):
    path_g = ml.bezier([(0, 0.0, 0.0), (0.6, 0.0, 0.0), (1.0, 0.0, 0.2), (1.2, 0.0, 0.7)], 80)
    path_l = [(p[0], p[1] - 0.04, p[2]) for p in path_g]
    m.part("pipe_gas", sweep(path_g, 0.0063, 32), "copper", mass=1.0)
    m.part("pipe_liquid", sweep(path_l, 0.0032, 24), "copper", pivot=path_l[0])
    ins = merge(sweep(path_g[5:-5], 0.0063 + 0.009, 32), sweep(path_l[5:-5], 0.0032 + 0.008, 24))
    tape = merge(*[torus(0.017, 0.0012, 32, 6).r(0, 90, 0).t(0.1 + 0.1 * k, -0.02, 0) for k in range(5)])
    m.part("insulation", ins, "foam_blk", extra=[(tape, "plastic_wht")])
    for nm, path, af, r in (("flare_nut_1", path_g, 0.026, 0.0065), ("flare_nut_2", path_l, 0.017, 0.0034)):
        p = path[0]
        nut = merge(ml.hexnut(af, 0.018, r * 2.0 + 0.002), lathe([(r + 0.0002, 0.009), (af * 0.48, 0.009), (af * 0.4, 0.014), (r + 0.0002, 0.014)], 48, closed=True))
        m.part(nm, nut.r(0, -90, 0).t(p[0] - 0.005, p[1], p[2]), "brass", pivot=p, joint=("prismatic", (1, 0, 0), 0, 0.2))


@model(85, "vacuum_pump", "Pam vakum dua peringkat 5 CFM: badan, suis, tolok vakum dan jarum.")
def vacuum_pump(m):
    motor = merge(cyl(0.07, 0.18, 96, bevel=0.01).r(0, 90, 0).t(-0.04, 0, 0.13),
                  *[rbox(0.16, 0.006, 0.01, 0.002, 1).t(-0.04, 0, 0.072).r(360.0 * k / 20, 0, 0).t(0, 0, 0.13 - 0.13) for k in range(0)])
    fins_ = merge(*[rbox(0.14, 0.003, 0.012, 0.001, 1).t(-0.04, 0, 0.07).r(360.0 * k / 24, 0, 0).t(0, 0, 0.0) for k in range(24)]).t(0, 0, 0.13)
    pump = rbox(0.10, 0.12, 0.13, 0.012, 3).t(0.11, 0, 0.11)
    tank = rbox(0.09, 0.14, 0.06, 0.01, 3).t(0.11, 0, 0.03)
    sight = cyl(0.015, 0.004, 32).r(90, 0, 0).t(0.11, -0.072, 0.04)
    handle = sweep(ml.bezier([(-0.10, 0, 0.2), (-0.10, 0, 0.27), (0.12, 0, 0.27), (0.12, 0, 0.18)], 40), 0.01, 16)
    ports = merge(*[merge(cyl(0.006, 0.02, 24).r(0, 90, 0).t(0.17, y, 0.14), ml.hexnut(0.012, 0.006).r(0, 90, 0).t(0.165, y, 0.14)) for y in (-0.03, 0.03)])
    base = rbox(0.32, 0.16, 0.012, 0.004, 2).t(0.03, 0, 0.006)
    m.part("body", merge(motor, pump), "paint_blue", mass=7.5,
           extra=[(fins_, "paint_blue"), (tank, "plastic_blk"), (sight, "lens_clear"), (handle, "plastic_blk"), (ports, "brass"), (base, "steel_dark")])
    sp = (-0.06, -0.071, 0.17)
    m.part("switch", rocker(0.012, 0.02, 0.006).r(90, 0, 0).t(*sp), "plastic_red", pivot=sp, joint=("revolute", (1, 0, 0), -10, 10))
    gp = (0.11, -0.06, 0.22)
    g = gauge_body(0.03, 0.02).r(0, 0, 0).t(*gp)
    face = cyl(0.028, 0.001, 64).t(gp[0], gp[1], gp[2] + 0.0195)
    ticks = gauge_ticks(0.03, 0.0).r(0, 0, 0).t(gp[0], gp[1], gp[2] + 0.0202)
    m.part("gauge", g, "chrome", pivot=gp, extra=[(face, "plastic_wht"), (ticks, "plastic_blk")])
    np_ = (gp[0], gp[1], gp[2] + 0.021)
    m.part("needle", needle(0.024, 0).r(0, 0, 225).t(*np_), "plastic_red", pivot=np_, parent="gauge", joint=("revolute", (0, 0, -1), 0, 270))


@model(86, "sink", "Singki keluli tahan karat untuk mencuci penapis: besen, pili dan pemegang.")
def sink(m):
    W, D = 0.60, 0.45
    top = extrude(ml.rrect(W, D, 0.03), 0.02, z0=0.88)
    bowl = lathe([(0, 0.70), (0.17, 0.70), (0.20, 0.72), (0.21, 0.88), (0.20, 0.88), (0.19, 0.73), (0.16, 0.712), (0, 0.712)], 96).s(1.1, 0.95, 1)
    drain = merge(tube(0.03, 0.02, 0.004, 48, z0=0.712), merge(*[box(0.04, 0.003, 0.003).r(0, 0, a).t(0, 0, 0.714) for a in (0, 60, 120)]))
    cab = rbox(W, D, 0.86, 0.01, 2).t(0, 0, 0.43)
    m.part("basin", merge(top, bowl), "chrome", mass=12, extra=[(drain, "steel_dark"), (cab, "paint_white")])
    tp = (0, D / 2 - 0.05, 0.90)
    tap = merge(lathe([(0, 0), (0.025, 0), (0.025, 0.01), (0.015, 0.02), (0.015, 0.12), (0, 0.12)], 64),
                sweep(ml.bezier([(0, 0, 0.11), (0, 0, 0.3), (0, -0.08, 0.34), (0, -0.18, 0.26), (0, -0.19, 0.21)], 60), 0.011, 24),
                lathe([(0, 0), (0.012, 0), (0.012, 0.015), (0, 0.015)], 32).r(180, 0, 0).t(0, -0.19, 0.215))
    m.part("tap", tap.t(*tp), "chrome", pivot=tp, joint=("revolute", (0, 0, 1), -60, 60))
    hp = (tp[0], tp[1], tp[2] + 0.13)
    h = merge(cyl(0.018, 0.03, 48, z0=0), rbox(0.11, 0.016, 0.012, 0.006, 4).r(0, -10, 0).t(0.05, 0, 0.03))
    m.part("handle", h.t(*hp), "chrome", pivot=hp, parent="tap", joint=("revolute", (0, 1, 0), -25, 0))


@model(87, "brush_coil_cleaner", "Berus pembersih sirip coil dan tin semburan pencuci coil.")
def brush_coil_cleaner(m):
    handle = merge(rbox(0.20, 0.03, 0.012, 0.006, 4).t(-0.02, 0, 0.01), rbox(0.08, 0.035, 0.012, 0.004, 3).t(0.11, 0, 0.01))
    bris = ml.Mesh()
    for i in range(20):
        for j in range(5):
            bris.add(box(0.0015, 0.0015, 0.025).t(0.075 + i * 0.0037, -0.012 + j * 0.006, -0.0085))
    m.part("brush", handle, "plastic_blk", mass=0.08, extra=[(bris, "bristle")])
    cp = (0.0, 0.15, 0.0)
    can = lathe([(0, 0), (0.030, 0), (0.033, 0.006), (0.033, 0.20), (0.028, 0.215), (0.015, 0.225), (0.015, 0.23), (0, 0.23)], 96)
    label = tube(0.0335, 0.033, 0.12, 96, z0=0.04)
    cap = lathe([(0, 0.23), (0.012, 0.23), (0.012, 0.255), (0.008, 0.26), (0, 0.26)], 48)
    nozzle = cyl(0.0025, 0.01, 16).r(0, 90, 0).t(0.013, 0, 0.25)
    m.part("spray_can", can.t(*cp), "chrome", pivot=cp,
           extra=[(label.t(*cp), "paint_green"), (merge(cap, nozzle).t(*cp), "plastic_wht")])
