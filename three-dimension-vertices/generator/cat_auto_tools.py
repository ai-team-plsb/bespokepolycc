"""Peralatan bengkel automotif (#19-#42)."""
import math

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box, cone
from common import gauge_body, gauge_ticks, needle, knob, cable, screw_head, push_button, coil_hose
from registry import model
import cat_vehicle as cv

TAU = math.tau


def caster(r=0.04, w=0.03, swivel=True):
    wheel = merge(cyl(r, w, 48, bevel=0.006).r(90, 0, 0), cyl(r * 0.45, w + 0.004, 32).r(90, 0, 0))
    fork = merge(rbox(0.006, w + 0.016, r * 1.3, 0.002, 1).t(0, 0, 0),
                 rbox(0.05, w + 0.016, 0.006, 0.002, 1).t(0, 0, r * 0.65))
    fork = merge(rbox(0.006, 0.004, r * 1.4, 0.001, 1).t(0, (w + 0.01) / 2, r * 0.3),
                 rbox(0.006, 0.004, r * 1.4, 0.001, 1).t(0, -(w + 0.01) / 2, r * 0.3),
                 rbox(r * 1.2, w + 0.014, 0.006, 0.002, 1).t(-r * 0.2, 0, r * 1.0),
                 cyl(0.008, 0.02, 16, z0=r * 1.0))
    return wheel, fork


# ------------------------------------------------------------------ #19
@model(19, "lift_2post", "Lif kereta 2 tiang 4 tan: tiang, karej, 4 lengan berputar, pad, kotak kawalan, kunci keselamatan, plat tapak.")
def lift_2post(m):
    H, SP = 2.85, 3.0  # post height, post spacing (centre)
    plate = merge(rbox(0.6, SP + 0.5, 0.012, 0.003, 1).t(0, 0, 0.006),
                  *[rbox(0.6, 0.004, 0.003, 0.001, 1).t(0, -SP / 2 + k * 0.1, 0.0135) for k in range(31)])
    m.part("base_plate", plate, "steel_dark", mass=60)
    # floor cover over hoses
    for nm, y in (("post_l", SP / 2), ("post_r", -SP / 2)):
        p = ml.Mesh()
        poly = [(-0.18, -0.15), (0.18, -0.15), (0.18, 0.15), (0.06, 0.15), (0.06, 0.05), (-0.06, 0.05), (-0.06, 0.15), (-0.18, 0.15)]
        col = extrude(poly, H, z0=0.02)
        p.add(col.r(0, 0, 180 if y > 0 else 0).t(0, y, 0))
        p.add(rbox(0.45, 0.45, 0.02, 0.003, 1).t(0, y, 0.01))
        p.add(merge(*[ml.bolt(0.016, 0.02).t(sx * 0.18, y + sy * 0.18, 0.02) for sx in (-1, 1) for sy in (-1, 1)]))
        p.add(rbox(0.4, 0.4, 0.06, 0.005, 2).t(0, y, H + 0.05))
        # safety lock ladder teeth
        for k in range(30):
            p.add(box(0.03, 0.01, 0.02).t(0, y - math.copysign(0.05, y) * 0.4, 0.3 + k * 0.08))
        m.part(nm, p, "paint_red", mass=180, pivot=(0, y, 0))
    m.parts[1].extra.append((cable([(0, SP / 2, H + 0.08), (0, 0.0, H + 0.25), (0, -SP / 2, H + 0.08)], 0.008), "rubber"))
    z0 = 0.12
    for nm, y in (("carriage_l", SP / 2), ("carriage_r", -SP / 2)):
        s = math.copysign(1, y)
        c = merge(rbox(0.24, 0.12, 0.70, 0.01, 2).t(0, y - s * 0.22, z0 + 0.35),
                  *[tube(0.04, 0.020, 0.10, 32).t(sx * 0.13, y - s * 0.30, z0 + 0.05) for sx in (-1, 1)])
        m.part(nm, c, "paint_grey", pivot=(0, y, z0), joint=("prismatic", (0, 0, 1), 0, 1.8), mass=60)
    for nm, y, ang, length, carriage in (("arm_fl", SP / 2, 60, 1.1, "carriage_l"), ("arm_rl", SP / 2, 120, 0.85, "carriage_l"),
                                         ("arm_fr", -SP / 2, -60, 1.1, "carriage_r"), ("arm_rr", -SP / 2, -120, 0.85, "carriage_r")):
        s = math.copysign(1, y)
        sx = 0.13 if "f" in nm[4] else -0.13
        piv = (sx, y - s * 0.30, z0 + 0.05)
        inner = rbox(length, 0.09, 0.07, 0.006, 2).t(length / 2, 0, 0)
        outer = rbox(length * 0.6, 0.075, 0.055, 0.005, 2).t(length * 0.85, 0, 0.0)
        pin = cyl(0.018, 0.13, 32)
        arm = merge(inner, outer, pin).r(0, 0, -s * (90 - abs(ang)) * (1 if ang > 0 else -1) + (0 if ang > 0 else 180) - 90 + 90)
        arm = merge(inner, outer, pin).r(0, 0, ang - 90 * s - (0 if s > 0 else 0)).t(*piv)
        m.part(nm, arm, "paint_red", pivot=piv, parent=carriage, joint=("revolute", (0, 0, 1), -60, 60), mass=25)
        a = math.radians(ang - 90 * s)
        tip = (piv[0] + (length * 1.1) * math.cos(a), piv[1] + (length * 1.1) * math.sin(a), piv[2] + 0.035)
        pad = merge(lathe([(0, 0), (0.07, 0), (0.07, 0.03), (0.065, 0.035), (0, 0.035)], 48,
                          lambda th, r, z: r if z < 0.03 else r), cyl(0.025, 0.08, 24, z0=-0.06))
        rubber_top = lathe([(0, 0.035), (0.068, 0.035), (0.068, 0.05), (0, 0.05)], 48,
                           lambda th, r, z: r * (1 - 0.03 * (math.cos(th * 12) > 0)) if z > 0.045 else r)
        m.part(nm.replace("arm", "pad"), pad.t(*tip), "steel_dark", pivot=tip, parent=nm,
               joint=("prismatic", (0, 0, 1), 0, 0.12), extra=[(rubber_top.t(*tip), "rubber")])
    cb = (0.25, SP / 2 + 0.05, 1.3)
    m.part("control_box", rbox(0.18, 0.12, 0.28, 0.01, 3).t(*cb), "paint_grey", pivot=cb, parent="post_l",
           extra=[(rbox(0.12, 0.002, 0.06, 0.003, 2).t(cb[0], cb[1] - 0.06, cb[2] + 0.08), "paper_label")])
    for nm, dz, mat in (("btn_up", 0.0, "plastic_grn"), ("btn_down", -0.07, "plastic_red")):
        p = (cb[0], cb[1] - 0.06, cb[2] + dz)
        b = merge(cyl(0.022, 0.008, 48, z0=0), push_button(0.017, 0.014).t(0, 0, 0.008)).r(90, 0, 0).t(*p)
        m.part(nm, b, mat, pivot=p, parent="control_box", joint=("prismatic", (0, 1, 0), 0, 0.006))
    for nm, y in (("lock_l", SP / 2), ("lock_r", -SP / 2)):
        s = math.copysign(1, y)
        p = (0, y - s * 0.17, z0 + 0.62)
        lk = merge(rbox(0.05, 0.03, 0.10, 0.004, 2).t(0, 0, -0.05), cyl(0.008, 0.07, 16).r(0, 90, 0),
                   sweep([(0.03, 0, 0), (0.08, 0, -0.03), (0.12, 0, -0.02)], 0.005, 10))
        m.part(nm, lk.t(*p), "paint_yellow", pivot=p, parent=f"carriage_{nm[-1]}", joint=("revolute", (1, 0, 0), -15, 0))


# ------------------------------------------------------------------ #20
@model(20, "trolley_jack", "Jek troli hidraulik 2 tan: tapak, roda hadapan, kastor belakang, lengan angkat, pelana, pemegang, injap pelepas.")
def trolley_jack(m):
    L = 0.70
    sides = ml.Mesh()
    for s in (-1, 1):
        poly = [(-0.35, 0.03), (0.30, 0.03), (0.33, 0.09), (0.0, 0.16), (-0.33, 0.16), (-0.35, 0.12)]
        sides.add(extrude(poly, 0.006).r(90, 0, 0).t(0, s * 0.13, 0))
    sides.add(rbox(0.65, 0.26, 0.006, 0.002, 1).t(-0.02, 0, 0.035))
    ram = merge(cyl(0.035, 0.16, 48).r(0, -60, 0).t(-0.12, 0, 0.11), cyl(0.028, 0.10, 32).r(0, 90, 0).t(-0.26, 0, 0.08))
    m.part("base", sides, "paint_red", mass=18, extra=[(ram, "steel_dark")])
    for nm, y in (("wheel_front_l", 0.15), ("wheel_front_r", -0.15)):
        p = (0.28, y, 0.04)
        w = merge(cyl(0.04, 0.025, 48, bevel=0.004).r(90, 0, 0), cyl(0.012, 0.03, 24).r(90, 0, 0)).t(*p)
        m.part(nm, w, "steel_dark", pivot=p, joint=("continuous", (0, 1, 0)))
    for nm, y in (("castor_l", 0.12), ("castor_r", -0.12)):
        wh, fk = caster(0.035, 0.025)
        p = (-0.32, y, 0.035)
        m.part(nm, fk.t(*p), "steel", pivot=(p[0], p[1], 0.07), joint=("continuous", (0, 0, 1)), extra=[(wh.t(*p), "plastic_blk")])
    arm = ml.Mesh()
    for s in (-1, 1):
        arm.add(extrude([(0, -0.025), (0.45, -0.02), (0.47, 0.0), (0.45, 0.02), (0, 0.025)], 0.008).r(90, 0, 0).t(0, s * 0.06, 0))
    arm.add(rbox(0.05, 0.12, 0.04, 0.004, 2).t(0.44, 0, 0))
    arm.add(cyl(0.012, 0.14, 24).r(90, 0, 0))
    arm.r(0, -14, 0).t(-0.15, 0, 0.12)
    m.part("lift_arm", arm, "paint_red", pivot=(-0.15, 0, 0.12), joint=("revolute", (0, 1, 0), -40, 5), mass=4)
    sp = (0.30, 0, 0.245)
    sad = merge(lathe([(0, 0), (0.06, 0), (0.06, 0.012), (0.055, 0.02), (0.05, 0.018), (0, 0.016)], 64,
                      lambda th, r, z: r * (1 - 0.06 * (math.cos(th * 8) > 0.7)) if z > 0.014 else r),
                cyl(0.018, 0.04, 24, z0=-0.04))
    m.part("saddle", sad.t(*sp), "steel", pivot=sp, parent="lift_arm", joint=("continuous", (0, 0, 1)))
    hp = (-0.34, 0, 0.12)
    h = merge(rbox(0.04, 0.08, 0.04, 0.004, 2), sweep([(0, 0, 0), (-0.4, 0, 0.35), (-0.95, 0, 0.75)], 0.014, 16),
              cyl(0.02, 0.15, 32).r(0, 90 - 36, 0).t(-0.93, 0, 0.73))
    m.part("handle", h.t(*hp), "steel_dark", pivot=hp, joint=("revolute", (0, 1, 0), -20, 50),
           extra=[(cyl(0.02, 0.14, 32).r(0, 54, 0).t(hp[0] - 0.93, 0, hp[2] + 0.73), "rubber")])
    rv = (-0.36, 0.0, 0.11)
    m.part("release_valve", merge(cyl(0.006, 0.03, 24).r(0, 90, 0), ml.hexnut(0.012, 0.008).r(0, 90, 0).t(-0.015, 0, 0)).t(*rv),
           "brass", pivot=rv, joint=("revolute", (1, 0, 0), 0, 360))


# ------------------------------------------------------------------ #21
@model(21, "jack_stand", "Dirian jek 3 tan: tapak piramid, tiang bergigi, tuil ratchet.")
def jack_stand(m):
    base = ml.Mesh()
    for k in range(4):
        a = 90 * k + 45
        leg = loft([[(x, y, 0) for x, y in [(-0.012, -0.08), (0.012, -0.08), (0.012, 0.08), (-0.012, 0.08)]],
                    [(x * 0.6, y * 0.4, 0.28) for x, y in [(-0.012, -0.08), (0.012, -0.08), (0.012, 0.08), (-0.012, 0.08)]]])
        leg.t(0, 0, 0)
        legm = leg.map(lambda p: (p[0] + 0.14 * (1 - p[2] / 0.28), p[1], p[2]))
        base.add(legm.r(0, 0, a))
        base.add(rbox(0.06, 0.05, 0.01, 0.003, 1).t(0.17, 0, 0.005).r(0, 0, a))
    base.add(tube(0.045, 0.024, 0.06, 6, z0=0.26).r(0, 0, 45))
    m.part("base", base, "paint_red", mass=3.5)
    col = rbox(0.040, 0.040, 0.38, 0.004, 2).t(0, 0, 0.19)
    for k in range(14):
        col.add(extrude([(0, 0), (0.008, 0.005), (0, 0.015)], 0.04).r(90, 0, 0).r(0, 0, 0).t(0.02, 0.02, 0.06 + k * 0.02))
    saddle = merge(rbox(0.09, 0.05, 0.02, 0.004, 2).t(0, 0, 0.39), *[rbox(0.012, 0.05, 0.04, 0.003, 2).t(s * 0.04, 0, 0.415) for s in (-1, 1)])
    m.part("column", merge(col, saddle).t(0, 0, 0.12), "paint_silver", pivot=(0, 0, 0.30), joint=("prismatic", (0, 0, 1), 0, 0.15))
    lp = (0.03, 0.0, 0.31)
    lever = merge(cyl(0.006, 0.06, 16).r(90, 0, 0), sweep([(0, 0, 0), (0.05, 0, -0.01), (0.12, 0, -0.06)], 0.006, 10),
                  sphere(0.012, 16).t(0.12, 0, -0.06))
    m.part("ratchet_lever", lever.t(*lp), "steel_dark", pivot=lp, joint=("revolute", (0, 1, 0), -30, 0))


# ------------------------------------------------------------------ #22
@model(22, "engine_hoist", "Kren enjin 2 tan lipat: tapak, kaki, tiang, boom teleskopik, silinder hidraulik, rantai, cangkuk, pemegang pam.")
def engine_hoist(m):
    m.part("base", merge(rbox(0.12, 0.8, 0.08, 0.004, 2).t(-0.6, 0, 0.12),
                         *[merge(*caster(0.05, 0.035)).t(-0.6, s * 0.36, 0.05) for s in (-1, 1)]), "paint_red", mass=30)
    legs = ml.Mesh()
    for s in (-1, 1):
        legs.add(rbox(1.3, 0.08, 0.08, 0.004, 2).r(0, 0, s * 8).t(0.05, s * 0.32, 0.12))
        legs.add(merge(*caster(0.045, 0.03)).t(0.68, s * 0.41, 0.045))
    m.part("legs", legs, "paint_red", parent="base", pivot=(-0.6, 0, 0.12), joint=("revolute", (0, 1, 0), 0, 85), mass=25)
    mast = merge(rbox(0.1, 0.1, 1.4, 0.004, 2).t(-0.6, 0, 0.86), *[rbox(0.4, 0.008, 0.25, 0.003, 1).r(0, 30, 0).t(-0.5, s * 0.054, 0.30) for s in (-1, 1)])
    m.part("mast", mast, "paint_red", parent="base", mass=20)
    bp = (-0.6, 0, 1.52)
    boom = merge(rbox(1.3, 0.09, 0.09, 0.004, 2).t(0.55, 0, 0), rbox(0.6, 0.07, 0.07, 0.004, 2).t(1.35, 0, 0),
                 *[cyl(0.008, 0.1, 16).r(90, 0, 0).t(0.3 + k * 0.1, 0, 0) for k in range(6)])
    boom.r(0, -15, 0).t(*bp)
    m.part("boom", boom, "paint_red", parent="mast", pivot=bp, joint=("revolute", (0, 1, 0), -25, 15), mass=22)
    rp = (-0.55, 0, 0.55)
    ram = merge(cyl(0.04, 0.6, 48, z0=0), cyl(0.022, 0.45, 32, z0=0.6), tube(0.03, 0.012, 0.03, 32).r(90, 0, 0).t(0, 0, 1.05))
    ram.r(0, 28, 0).t(*rp)
    m.part("ram", ram, "steel_dark", parent="mast", pivot=rp, joint=("revolute", (0, 1, 0), -10, 10))
    tip = (bp[0] + 1.6 * math.cos(math.radians(15)), 0, bp[2] + 1.6 * math.sin(math.radians(15)))
    chain = ml.Mesh()
    n = 12
    for k in range(n):
        link = torus(0.012, 0.0035, 24, 10).s(1.6, 1, 1).r(90, 90 if k % 2 else 0, 0) if False else torus(0.012, 0.0035, 24, 10).s(1, 1, 1.7)
        link = torus(0.012, 0.0035, 24, 10).s(1, 1.7, 1).r(90, 0, 90 * (k % 2))
        chain.add(link.t(tip[0], 0, tip[2] - 0.035 - k * 0.032))
    m.part("chain", chain, "steel", parent="boom", pivot=(tip[0], 0, tip[2] - 0.02), joint=("revolute", (0, 1, 0), -45, 45))
    hz = tip[2] - 0.035 - n * 0.032
    hook = merge(sweep(ml.bezier([(0, 0, 0), (0, 0, -0.04), (0.03, 0, -0.09), (0.0, 0, -0.12), (-0.03, 0, -0.09), (-0.025, 0, -0.07)], 48),
                       [0.008] * 30 + [0.012] * 19, 16),
                 torus(0.016, 0.005, 24, 10).r(90, 0, 0).t(0, 0, 0.01),
                 rbox(0.03, 0.003, 0.03, 0.001, 1).r(0, 30, 0).t(-0.02, 0, -0.06))
    hook = merge(sweep(ml.bezier([(0, 0, 0), (0, 0, -0.04), (0.035, 0, -0.09), (0.0, 0, -0.125), (-0.03, 0, -0.095), (-0.028, 0, -0.07)], 49), 0.009, 16),
                 torus(0.016, 0.005, 24, 10).r(90, 0, 0).t(0, 0, 0.01))
    m.part("hook", hook.t(tip[0], 0, hz), "paint_yellow", parent="chain", pivot=(tip[0], 0, hz), joint=("continuous", (0, 0, 1)))
    hp = (-0.55, 0.07, 0.6)
    handle = merge(rbox(0.04, 0.03, 0.06, 0.004, 2), sweep([(0, 0, 0), (-0.3, 0.05, 0.1), (-0.65, 0.08, 0.15)], 0.012, 12))
    m.part("pump_handle", handle.t(*hp), "steel_dark", parent="mast", pivot=hp, joint=("revolute", (0, 1, 0), -20, 40),
           extra=[(cyl(0.016, 0.12, 24).r(0, 77, 8).t(hp[0] - 0.62, hp[1] + 0.077, hp[2] + 0.145), "rubber")])


@model(23, "wheel_chock", "Penahan roda getah berbentuk baji dengan alur cengkam (satu objek).")
def wheel_chock(m):
    prof = [(-0.11, 0), (0.11, 0), (0.11, 0.02), (-0.03, 0.13), (-0.11, 0.13)]
    ch = extrude(prof, 0.18).r(90, 0, 0)
    for k in range(7):
        ch.add(rbox(0.016, 0.18, 0.012, 0.004, 2).r(0, -38, 0).t(-0.02 + k * 0.018, 0, 0.12 - k * 0.0145))
    ch.add(torus(0.022, 0.006, 32, 10).r(0, 90, 0).t(-0.116, 0, 0.075))
    m.part("wheel_chock", ch, "rubber", mass=1.2)


@model(24, "oil_drainer", "Penadah minyak terpakai beroda 80 L: badan tangki, corong boleh laras, roda.")
def oil_drainer(m):
    body = lathe([(0, 0.12), (0.22, 0.12), (0.24, 0.16), (0.24, 0.62), (0.22, 0.66), (0.05, 0.68), (0, 0.68)], 96)
    gauge = merge(cyl(0.012, 0.35, 16).t(0.245, 0, 0.38), cyl(0.02, 0.03, 16).t(0.245, 0, 0.56))
    m.part("body", body, "paint_yellow", mass=12, extra=[(gauge, "lens_clear")])
    fp = (0, 0, 0.68)
    fun = merge(cyl(0.022, 0.80, 32, z0=0), tube(0.026, 0.020, 0.04, 32, z0=0.7),
                lathe([(0.06, 0), (0.30, 0.12), (0.31, 0.14), (0.29, 0.14), (0.055, 0.015)], 96, closed=True).t(0, 0, 0.80),
                tube(0.25, 0.24, 0.005, 96, z0=0.89),
                merge(*[box(0.5, 0.004, 0.004).r(0, 0, a).t(0, 0, 0.90) for a in range(0, 180, 20)]))
    m.part("funnel", fun.t(*fp), "plastic_blk", pivot=fp, joint=("prismatic", (0, 0, 1), 0, 0.5))
    wh = ml.Mesh()
    for k in range(4):
        a = TAU * k / 4 + math.pi / 4
        w, f = caster(0.05, 0.035)
        wh.add(merge(w, f).t(0.22 * math.cos(a), 0.22 * math.sin(a), 0.05))
    wh.add(merge(*[rbox(0.5, 0.03, 0.02, 0.003, 1).r(0, 0, a).t(0, 0, 0.11) for a in (45, 135)]))
    m.part("wheels", wh, "plastic_blk", pivot=(0, 0, 0.05))


def drum_mesh(r=0.286, h=0.88):
    def ribs(th, rr, z):
        for zc in (h / 3, 2 * h / 3):
            if abs(z - zc) < 0.02 and rr > r * 0.98:
                return rr + 0.012 * math.cos((z - zc) / 0.02 * math.pi / 2)
        return rr
    prof = [(0, 0.01), (r - 0.01, 0.01), (r, 0.0), (r + 0.006, 0.012), (r, 0.025)]
    prof += [(r, 0.025 + (h - 0.05) * k / 60) for k in range(61)]
    prof += [(r + 0.006, h - 0.012), (r, h), (r - 0.01, h - 0.01), (0, h - 0.01)]
    return lathe(prof, 128, ribs)


@model(25, "oil_drum_used", "Dram minyak terpakai 205 L dengan penutup lubang isi boleh buka.")
def oil_drum_used(m):
    d = drum_mesh()
    label = loft([[(0.288 * math.cos(a), 0.288 * math.sin(a), z) for a in [math.radians(-30 + 60 * k / 24) for k in range(25)] + [math.radians(30 - 60 * k / 24) for k in range(25)]]
                  for z in ()]) if False else rbox(0.002, 0.3, 0.2, 0.001, 1).t(0.288, 0, 0.45)
    bung = merge(tube(0.04, 0.028, 0.01, 48, z0=0.87).t(0.15, 0, 0), tube(0.022, 0.012, 0.01, 32, z0=0.87).t(-0.18, 0.05, 0))
    m.part("drum", d, "paint_blue", mass=18, extra=[(label, "paper_label"), (bung, "steel")])
    lp = (0.15, 0, 0.88)
    lid = merge(cyl(0.032, 0.012, 48, z0=0), rbox(0.04, 0.008, 0.012, 0.002, 1).t(0, 0, 0.018))
    lid = lathe([(0, 0), (0.033, 0), (0.033, 0.010), (0, 0.010)], 48, lambda th, r, z: r * (1 - 0.06 * (math.cos(th * 18) > 0.4)) if r > 0.03 else r)
    lid.add(rbox(0.045, 0.01, 0.014, 0.002, 1).t(0, 0, 0.016))
    m.part("lid", lid.t(*lp), "steel_dark", pivot=lp, joint=("revolute", (0, 0, 1), 0, 1080))


def jug(w=0.18, d=0.10, h=0.28, neck_r=0.025, handle=True, seg=64):
    """Blow-moulded oil jug with integrated handle, neck on +Z."""
    secs = []
    for k in range(41):
        z = h * k / 40
        t = z / h
        sw = w * (1 if t < 0.75 else 1 - 0.55 * ((t - 0.75) / 0.25) ** 1.2)
        sd = d * (1 if t < 0.75 else 1 - 0.45 * ((t - 0.75) / 0.25) ** 1.2)
        loop = [(x, y, z) for x, y in ml.superellipse(sw, sd, 4.5, seg)]
        secs.append(loop)
    body = loft(secs)
    neck = tube(neck_r, neck_r * 0.85, 0.03, 48, z0=h - 0.002).t(w * 0.22, 0, 0)
    body.add(cyl(neck_r, 0.03, 48, z0=h - 0.005).t(w * 0.22, 0, 0))
    if handle:
        body.add(sweep(ml.bezier([(-w * 0.45, 0, h * 0.95), (-w * 0.5, 0, h * 1.08), (-w * 0.1, 0, h * 1.12), (0.0, 0, h * 0.98)], 40), 0.012, 16))
    lab = rbox(w * 0.8, 0.002, h * 0.5, 0.004, 2).t(0, -d / 2 - 0.001, h * 0.4)
    return body, lab, (w * 0.22, 0, h + 0.025)


def screw_cap(r, h, ridges=40):
    return lathe([(0, 0), (r, 0), (r, h * 0.9), (r * 0.92, h), (0, h)], 96,
                 lambda th, rr, z: rr * (1 - 0.04 * (math.cos(th * ridges) > 0.3)) if rr > r * 0.9 and z < h * 0.9 else rr)


@model(26, "oil_bottle_5w30", "Botol minyak enjin 5W-30 4 L (betul): botol dan penutup skru.")
def oil_bottle_5w30(m):
    b, lab, cap_p = jug()
    m.part("bottle", b, "plastic_blk", mass=3.7, extra=[(lab, "paper_label")])
    m.part("cap", screw_cap(0.029, 0.025).t(*cap_p).t(0, 0, -0.012), "plastic_yel", pivot=cap_p, joint=("revolute", (0, 0, 1), 0, 1440))


@model(27, "oil_wrong_80w90", "Botol minyak gear 80W-90 (pilihan salah untuk enjin) - satu objek.")
def oil_wrong_80w90(m):
    b, lab, cap_p = jug(0.11, 0.07, 0.22, 0.018)
    cap = screw_cap(0.021, 0.022).t(*cap_p).t(0, 0, -0.012)
    m.part("oil_wrong_80w90", b, "plastic_red", mass=1.1, extra=[(lab, "paper_label"), (cap, "plastic_blk")])


@model(28, "brake_fluid", "Botol cecair brek DOT4 500 ml (satu objek).")
def brake_fluid(m):
    body = lathe([(0, 0), (0.035, 0), (0.038, 0.004), (0.038, 0.13), (0.03, 0.15), (0.014, 0.16), (0.014, 0.172), (0, 0.172)], 96)
    cap = screw_cap(0.017, 0.02).t(0, 0, 0.162)
    lab = tube(0.0385, 0.0375, 0.08, 96, z0=0.03)
    m.part("brake_fluid", body, "plastic_wht", mass=0.55, extra=[(cap, "plastic_yel"), (lab, "paper_label")])


@model(29, "funnel", "Corong minyak plastik dengan muncung lentur (satu objek).")
def funnel(m):
    f = lathe([(0.008, 0), (0.011, 0), (0.013, 0.09), (0.075, 0.17), (0.078, 0.18), (0.074, 0.18), (0.0095, 0.09), (0.008, 0.002)], 96, closed=True)
    f.add(torus(0.077, 0.004, 96, 10).t(0, 0, 0.18))
    f.add(torus(0.012, 0.004, 24, 8).r(90, 0, 0).t(0.085, 0, 0.178))
    m.part("funnel", f, "plastic_org", mass=0.12)


@model(30, "oil_filter_new", "Penapis minyak spin-on baharu: badan penapis dan gasket getah.")
def oil_filter_new(m):
    def flutes(th, r, z):
        if 0.012 < z < 0.07 and r > 0.0375:
            return r + 0.0015 * math.cos(th * 36)
        return r
    body = lathe([(0, 0.085), (0.034, 0.085), (0.038, 0.08), (0.038, 0.008), (0.035, 0.002), (0.012, 0.0), (0.012, -0.003), (0, -0.003)], 128, flutes)
    plate = merge(tube(0.032, 0.0115, 0.004, 96, z0=-0.004),
                  tube(0.0115, 0.0095, 0.012, 48, z0=-0.012),
                  *[cyl(0.004, 0.001, 16, z0=-0.0045).t(0.022 * math.cos(TAU * k / 8), 0.022 * math.sin(TAU * k / 8), 0) for k in range(8)])
    m.part("filter", body, "paint_blue", mass=0.35, extra=[(plate, "steel")])
    g = lathe([(0.0295, -0.0085), (0.0315, -0.0085), (0.0315, -0.004), (0.0295, -0.004)], 96, closed=True)
    m.part("gasket", g, "rubber", pivot=(0, 0, -0.004))


@model(31, "filter_wrench", "Sepana penapis minyak jenis tali/cengkam boleh laras (satu objek).")
def filter_wrench(m):
    band = tube(0.042, 0.038, 0.025, 128)
    handle = merge(rbox(0.02, 0.025, 0.03, 0.003, 2).t(0.045, 0, 0), sweep([(0.05, 0, 0), (0.25, 0, 0)], 0.011, 20))
    grip = sweep([(0.13, 0, 0), (0.26, 0, 0)], 0.014, 24)
    m.part("filter_wrench", merge(band, handle), "steel", extra=[(grip, "plastic_red")], mass=0.3)


def ratchet(length=0.25, head_r=0.022, grip_mat_mesh=True):
    head = merge(cyl(head_r, 0.016, 64), cyl(0.006, 0.02, 32).t(0, 0, -0.018),
                 rbox(0.0127, 0.0127, 0.01, 0.0005, 1).t(0, 0, -0.013),  # 1/2 inch drive
                 cyl(0.006, 0.004, 24).t(0.0, -0.012, 0.010))           # reversing lever
    neck = loft([[(x, y, z) for y, z in ml.superellipse(w, 0.012, 3, 32)] for x, w in
                 [(head_r * 0.8, 0.026), (0.05, 0.018), (0.08, 0.017)]])
    grip = loft([[(x, y, z) for y, z in ml.superellipse(w, h, 2.5, 32)] for x, w, h in
                 [(0.08, 0.022, 0.016), (0.10, 0.026, 0.02)] + [(0.10 + (length - 0.11) * k / 10, 0.026, 0.02) for k in range(1, 11)]
                 + [(length, 0.02, 0.016)]])
    return merge(head, neck), grip


def socket(af_mm, length=0.038, drive=0.0127):
    od = af_mm / 1000 * 1.45
    prof = [(af_mm / 1000 / 2 * 1.08, 0), (od / 2, 0), (od / 2, length * 0.5), (drive * 0.95, length * 0.62), (drive * 0.95, length), (drive * 0.4, length), (drive * 0.4, length * 0.6), (af_mm / 1000 / 2 * 1.08, length * 0.55)]
    s = lathe(prof, 12, closed=True)
    s = lathe(prof, 96, lambda th, r, z: (r / math.cos(((th + math.pi / 12) % (math.pi / 6)) - math.pi / 12)) if r < af_mm / 1000 * 0.6 and z < length * 0.55 else r, closed=True)
    return s


@model(32, "socket_wrench_17", "Ratchet 1/2\" dengan soket 17 mm 12 mata.")
def socket_wrench_17(m):
    head, grip = ratchet()
    m.part("ratchet", head, "chrome", mass=0.45, extra=[(grip, "plastic_blk")])
    s = socket(17).r(180, 0, 0).t(0, 0, -0.018)
    m.part("socket", s, "chrome", pivot=(0, 0, -0.018), joint=("prismatic", (0, 0, 1), -0.04, 0))


@model(33, "torque_wrench", "Sepana tork 1/2\" 40-210 Nm: pemegang, kepala ratchet dan skala mikrometer.")
def torque_wrench(m):
    tube_ = merge(cyl(0.012, 0.32, 64).r(0, 90, 0).t(0.20, 0, 0), cyl(0.008, 0.06, 32).r(0, 90, 0).t(0.03, 0, 0))
    grip = lathe([(0, 0), (0.016, 0), (0.017, 0.01)] + [(0.017 - 0.001 * (k % 2), 0.01 + 0.012 * k) for k in range(10)] + [(0.015, 0.13), (0, 0.13)], 64)
    grip.r(0, 90, 0).t(0.36, 0, 0)
    m.part("handle", tube_, "chrome", mass=1.2, pivot=(0.2, 0, 0), extra=[(grip, "plastic_blk")])
    h, _g = ratchet()
    m.part("head", h.t(-0.0, 0, 0), "chrome", pivot=(0, 0, 0))
    sp = (0.30, 0, 0)
    scale = merge(tube(0.0135, 0.012, 0.06, 96).r(0, 90, 0).t(0.27, 0, 0),
                  *[box(0.0006, 0.002 if k % 5 else 0.004, 0.0004).t(0.245 + k * 0.0025, 0, 0.0124 + 0.0002) for k in range(40)])
    m.part("scale", scale, "steel", pivot=sp, joint=("continuous", (1, 0, 0)))


@model(34, "cross_wrench", "Sepana silang roda 17/19/21/23 mm (satu objek).")
def cross_wrench(m):
    w = ml.Mesh()
    for k, af in enumerate((17, 19, 21, 23)):
        a = 90 * k
        arm = sweep([(0, 0, 0), (0.19, 0, 0)], 0.009, 24, caps=True)
        sk = socket(af, 0.03).r(0, 90, 0).t(0.19, 0, 0)
        w.add(merge(arm, sk).r(0, 0, a))
    w.add(sphere(0.016, 32))
    m.part("cross_wrench", w, "chrome", mass=1.6)


@model(35, "tyre_inflator", "Pengisi angin tayar dengan tolok: badan, tolok, jarum, hujung hos, picu.")
def tyre_inflator(m):
    body = merge(rbox(0.05, 0.035, 0.12, 0.012, 4).t(0, 0, 0.06), cyl(0.012, 0.06, 32).r(0, 90, 0).t(0.04, 0, 0.11))
    hose = cable([(0, 0, 0.0), (0.0, 0, -0.1), (0.15, 0, -0.25), (0.35, 0, -0.15), (0.45, 0, -0.05)], 0.006)
    m.part("body", body, "paint_red", mass=0.6, extra=[(hose, "rubber")])
    gp = (0.0, -0.02, 0.17)
    g = gauge_body(0.04, 0.025).r(90, 0, 0).t(*gp)
    m.part("gauge", g, "chrome", pivot=gp, extra=[(gauge_ticks(0.04, 0.0245).r(90, 0, 0).t(*gp), "plastic_blk"),
                                                  (cyl(0.037, 0.001, 64).r(90, 0, 0).t(gp[0], gp[1] - 0.023, gp[2]), "plastic_wht")])
    np_ = (gp[0], gp[1] - 0.027, gp[2])
    m.part("needle", needle(0.032, 0).r(90, 0, 0).r(0, 135, 0).t(*np_), "plastic_red", pivot=np_, parent="gauge",
           joint=("revolute", (0, -1, 0), 0, 270))
    he = (0.45, 0, -0.05)
    chuck = merge(cyl(0.010, 0.05, 32).r(0, 90, 0).t(0.025, 0, 0), lathe([(0.004, 0), (0.012, 0), (0.012, 0.025), (0.004, 0.025)], 48, closed=True).r(0, 90, 0).t(0.05, 0, 0))
    m.part("hose_end", chuck.t(*he), "brass", pivot=he)
    tp = (0.025, 0, 0.09)
    trig = merge(rbox(0.012, 0.02, 0.05, 0.004, 2).t(0, 0, -0.025), cyl(0.004, 0.024, 16).r(90, 0, 0))
    trig = rbox(0.06, 0.02, 0.012, 0.005, 3).r(0, 15, 0).t(0.03, 0, -0.01)
    m.part("trigger", trig.t(*tp), "steel_dark", pivot=tp, joint=("revolute", (0, 1, 0), -15, 0))


@model(36, "nut_tray", "Dulang nat bermagnet keluli tahan karat (satu objek).")
def nut_tray(m):
    t = lathe([(0, 0.0), (0.06, 0.0), (0.075, 0.035), (0.077, 0.037), (0.075, 0.037), (0.058, 0.002), (0, 0.002)], 128)
    t = lathe([(0.0, 0.006), (0.06, 0.006), (0.075, 0.04), (0.078, 0.042), (0.073, 0.042), (0.058, 0.009), (0.0, 0.009)], 128)
    t.add(cyl(0.035, 0.006, 64, z0=0))
    t.add(merge(cyl(0.04, 0.006, 64, z0=0)))
    m.part("nut_tray", t, "chrome", mass=0.35, extra=[(cyl(0.04, 0.004, 64, z0=-0.003), "rubber")])


@model(37, "spark_plug_old", "Palam pencucuh lama dengan hujung bersalut jelaga: palam dan hujung berjelaga.")
def spark_plug_old(m):
    ins, metal = cv.spark_plug_mesh()
    m.part("plug", ins, "ceramic", mass=0.05, extra=[(metal, "steel_dark")])
    soot = merge(lathe([(0.0013, -0.0005), (0.0050, 0.000), (0.0062, 0.004), (0.0062, 0.0035), (0.0013, 0.0)], 48, closed=True),
                 rbox(0.0026, 0.0035, 0.005, 0.0008, 2).t(0.006, 0, 0.001), rbox(0.0065, 0.0035, 0.0022, 0.0008, 2).t(0.003, 0, -0.0006))
    m.part("tip_sooty", soot, "soot", pivot=(0, 0, 0))


@model(38, "spark_plug_new", "Palam pencucuh baharu iridium dengan elektrod bersih.")
def spark_plug_new(m):
    ins, metal = cv.spark_plug_mesh()
    m.part("plug", ins, "ceramic", mass=0.05, extra=[(metal, "chrome")])
    e = merge(cyl(0.0006, 0.003, 24, z0=0.0), rbox(0.0015, 0.0025, 0.004, 0.0002, 1).t(0.006, 0, 0.0012),
              rbox(0.0062, 0.0025, 0.0012, 0.0002, 1).t(0.0029, 0, -0.0011))
    m.part("electrode", e, "steel", pivot=(0, 0, 0))


@model(39, "spark_socket_set", "Set soket palam pencucuh 16 mm: ratchet 3/8\", sambungan 150 mm, soket bergetah.")
def spark_socket_set(m):
    head, grip = ratchet(0.2, 0.018)
    m.part("ratchet", head, "chrome", mass=0.35, extra=[(grip, "plastic_blk")])
    ext = merge(cyl(0.0085, 0.15, 48, z0=-0.165), rbox(0.0095, 0.0095, 0.012, 0.0004, 1).t(0, 0, -0.171),
                tube(0.011, 0.005, 0.015, 48, z0=-0.015))
    m.part("extension", ext, "chrome", pivot=(0, 0, -0.008), joint=("prismatic", (0, 0, 1), -0.03, 0))
    s = socket(16, 0.065, 0.0095).r(180, 0, 0).t(0, 0, -0.165)
    rub = tube(0.0090, 0.0085, 0.012, 48, z0=-0.23)
    m.part("socket", s, "chrome", pivot=(0, 0, -0.17), parent="extension", joint=("prismatic", (0, 0, 1), -0.04, 0),
           extra=[(rub, "rubber")])


@model(40, "feeler_gauge", "Tolok kelegaan (feeler gauge) 0.05-1.00 mm: badan dan bilah kipas.")
def feeler_gauge(m):
    body = merge(extrude(ml.rrect(0.11, 0.016, 0.006), 0.002, z0=0.0).t(0.04, 0, 0),
                 extrude(ml.rrect(0.11, 0.016, 0.006), 0.002, z0=0.03).t(0.04, 0, 0),
                 cyl(0.006, 0.034, 32, z0=0), ml.hexnut(0.009, 0.004).t(0, 0, 0.034))
    m.part("body", body, "steel_dark", mass=0.1)
    bl = ml.Mesh()
    for k in range(20):
        th = 0.0001 + k * 0.00005
        bl.add(extrude([(0, -0.006), (0.09, -0.005), (0.1, 0.0), (0.09, 0.005), (0, 0.006)] + [], th, z0=0.002 + k * 0.0014).r(0, 0, k * 4))
    m.part("blades", bl, "steel", pivot=(0, 0, 0.002), joint=("revolute", (0, 0, 1), -80, 0))


def clamp(color):
    """Spring jaw battery clamp, jaws pointing +X."""
    jaw_a = loft([[(x, y, z + 0.004) for y, z in ml.superellipse(w, 0.008, 3, 24)] for x, w in [(-0.06, 0.03), (0.0, 0.028), (0.06, 0.012)]])
    jaw_b = jaw_a.copy().s(1, 1, -1)
    teeth = merge(*[box(0.004, 0.012, 0.004).t(0.03 + k * 0.006, 0, -0.001) for k in range(5)])
    grip_a = loft([[(x, y, z + 0.012) for y, z in ml.superellipse(0.034, 0.016, 2.5, 24)] for x in (-0.13, -0.10, -0.06)])
    grip_b = grip_a.copy().s(1, 1, -1)
    spring = sweep(ml.helix(0.006, 0.003, 4, 24, -0.006), 0.0012, 8).r(90, 0, 0).t(-0.04, -0.008, 0)
    return merge(jaw_a, jaw_b, teeth, spring), merge(grip_a, grip_b)


@model(41, "jumper_cables", "Kabel pelompat bateri 4 m: 2 klip merah dan 2 klip hitam (kabel termasuk dalam klip _1).")
def jumper_cables(m):
    pts = {"clamp_red_1": (0.0, 0.10, 0.0), "clamp_red_2": (1.2, 0.10, 0.0), "clamp_black_1": (0.0, -0.10, 0.0), "clamp_black_2": (1.2, -0.10, 0.0)}
    for nm, p in pts.items():
        metal, grip = clamp(nm)
        col = "plastic_red" if "red" in nm else "plastic_blk"
        if nm.endswith("_1"):
            q = pts[nm[:-1] + "2"]
            path = [(p[0] - 0.13, p[1], p[2]), (p[0] - 0.3, p[1], 0.0), (0.6, p[1] * 2.5, 0.0), (q[0] + 0.3 + 0.2, q[1], 0.0), (q[0] + 0.13, q[1], q[2])]
            grip.add(cable(path, 0.006))
        if nm.endswith("_2"):
            metal.r(0, 0, 180)
            grip.r(0, 0, 180)
        m.part(nm, grip.t(*p), col, pivot=p, extra=[(metal.t(*p), "copper")], mass=0.3,
               joint=None if nm == "clamp_red_1" else ("revolute", (0, 0, 1), -180, 180))


@model(42, "toolbox", "Kotak alat logam cantilever: kotak, penutup berengsel, dulang keluar.")
def toolbox(m):
    W, D, H = 0.50, 0.22, 0.20
    shell = ml.Mesh()
    t = 0.0015
    shell.add(box(W, D, t).t(0, 0, t / 2))
    for s in (-1, 1):
        shell.add(box(W, t, H).t(0, s * (D / 2 - t / 2), H / 2))
        shell.add(box(t, D, H).t(s * (W / 2 - t / 2), 0, H / 2))
        shell.add(rbox(0.04, 0.012, 0.03, 0.003, 2).t(s * 0.18, -D / 2 - 0.006, H - 0.02))
    m.part("box", shell, "paint_red", mass=3.0)
    lid = merge(box(W + 0.004, D + 0.004, t).t(0, 0, 0.04), *[box(W + 0.004, t, 0.04).t(0, s * (D / 2 + 0.002), 0.02) for s in (-1, 1)],
                *[box(t, D + 0.004, 0.04).t(s * (W / 2 + 0.002), 0, 0.02) for s in (-1, 1)])
    handle = merge(sweep(ml.bezier([(-0.12, 0, 0.041), (-0.11, 0, 0.07), (0.11, 0, 0.07), (0.12, 0, 0.041)], 40), 0.008, 16))
    hp = (0, D / 2 + 0.002, H)
    m.part("lid", lid.t(0, 0, H), "paint_red", pivot=hp, joint=("revolute", (1, 0, 0), 0, 110),
           extra=[(handle.t(0, 0, H), "plastic_blk"), (cyl(0.004, W, 16).r(0, 90, 0).t(0, D / 2 + 0.002, H), "steel")])
    tray = merge(box(W - 0.01, D - 0.01, t).t(0, 0, 0), *[box(W - 0.01, t, 0.05).t(0, s * (D / 2 - 0.005), 0.025) for s in (-1, 1)],
                 *[box(t, D - 0.01, 0.05).t(x, 0, 0.025) for x in (-(W / 2 - 0.005), -0.08, 0.08, W / 2 - 0.005)])
    m.part("tray", tray.t(0, 0, H - 0.055), "paint_grey", pivot=(0, 0, H - 0.055), joint=("prismatic", (0, 0, 1), 0, 0.1))
