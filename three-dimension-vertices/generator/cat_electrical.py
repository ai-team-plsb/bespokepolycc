"""Elektrik (#43-#69)."""
import math
import random

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box, cone
from common import (gauge_body, gauge_ticks, needle, knob, cable, screw_head, push_button, rocker,
                    terminal_screw, mcb, fins)
from registry import model

TAU = math.tau


# ------------------------------------------------------------------ #43
@model(43, "plug_bs1363", "Plag 3 pin BS1363 13 A terbuka (untuk latihan pendawaian): semua komponen dalaman berasingan.")
def plug_bs1363(m):
    W, D, H = 0.050, 0.025, 0.055  # width(X), depth(Z, pins point -Z), height(Y)
    base = rbox(W, H, 0.012, 0.004, 4).t(0, 0, 0.006)
    # internal ribs
    for x in (-0.010, 0.010):
        base.add(box(0.0015, H * 0.6, 0.006).t(x, -0.004, 0.015))
    base.add(box(W * 0.8, 0.0015, 0.006).t(0, 0.012, 0.015))
    m.part("base", base, "plastic_wht", mass=0.02)
    cover = rbox(W, H, 0.016, 0.006, 5).t(0, 0, 0.012 + 0.008)
    cover.add(rbox(W * 0.7, H * 0.25, 0.002, 0.003, 2).t(0, -0.012, 0.029))  # grip texture panel
    m.part("cover", cover, "plastic_wht", pivot=(0, 0, 0.012), joint=("prismatic", (0, 0, 1), 0, 0.05))
    pins = {"l": (0.011, 0.0), "n": (-0.011, 0.0), "e": (0.0, 0.0225)}
    for k, (x, y) in pins.items():
        if k == "e":
            pin = rbox(0.004, 0.008, 0.0228, 0.0005, 1).t(x, y, -0.0114)
            sleeve = None
        else:
            pin = rbox(0.004, 0.0064, 0.0178, 0.0005, 1).t(x, y, -0.0089)
            sleeve = rbox(0.0042, 0.0066, 0.009, 0.0005, 1).t(x, y, -0.0045)
        ex = [(sleeve, "plastic_blk")] if sleeve else []
        m.part(f"pin_{k}", pin, "brass", pivot=(x, y, 0), extra=ex)
    terms = {"l": (0.011, 0.002, 0.012), "n": (-0.011, 0.002, 0.012), "e": (0.0, 0.016, 0.012)}
    for k, p in terms.items():
        blk = merge(rbox(0.007, 0.007, 0.007, 0.0005, 1).t(0, 0, 0.0035), tube(0.0022, 0.0015, 0.007, 24).r(0, 90, 0).t(0, 0, 0.0035))
        m.part(f"term_{k}", blk.t(*p), "brass", pivot=p)
        sp = (p[0], p[1], p[2] + 0.007)
        thread = cyl(0.0012, 0.004, 24, z0=-0.004)
        m.part(f"screw_{k}", merge(screw_head(0.0035, 0.0012, "slot"), thread).t(*sp), "brass", pivot=sp, joint=("revolute", (0, 0, 1), 0, 1440))
    fh = (0.011, -0.014, 0.012)
    holder = merge(*[merge(rbox(0.006, 0.003, 0.009, 0.0003, 1), torus(0.0032, 0.0005, 16, 6).r(90, 0, 0).t(0, 0, 0.0015)).t(0, s * 0.012, 0.0045)
                     for s in (-1, 1)]).t(*fh)
    m.part("fuse_holder", holder, "brass", pivot=fh)
    m.part("fuse", fuse_mesh().r(90, 0, 0).t(fh[0], fh[1], fh[2] + 0.0075), "ceramic", pivot=(fh[0], fh[1], fh[2] + 0.0075),
           joint=("prismatic", (0, 0, 1), 0, 0.02), extra=[(fuse_caps().r(90, 0, 0).t(fh[0], fh[1], fh[2] + 0.0075), "steel")])
    gp = (0, -0.024, 0.014)
    grip = rbox(0.018, 0.004, 0.005, 0.001, 1).t(*gp)
    m.part("grip", grip, "plastic_wht", pivot=gp)
    for k, s in ((1, -1), (2, 1)):
        sp = (s * 0.0075, gp[1], gp[2] + 0.0025)
        m.part(f"grip_screw_{k}", merge(screw_head(0.003, 0.001, "cross"), cyl(0.0008, 0.008, 16, z0=-0.008)).t(*sp), "steel",
               pivot=sp, joint=("revolute", (0, 0, 1), 0, 1440))
    cs = (0, 0.0, 0.028)
    m.part("cover_screw", merge(screw_head(0.006, 0.002, "cross"), cyl(0.0016, 0.02, 24, z0=-0.02)).t(*cs), "steel",
           pivot=cs, joint=("revolute", (0, 0, 1), 0, 1440))


def fuse_mesh(L=0.0254, r=0.0032):
    return lathe([(0, -L / 2 + 0.0055), (r * 0.94, -L / 2 + 0.0055), (r * 0.94, L / 2 - 0.0055), (0, L / 2 - 0.0055)], 48)


def fuse_caps(L=0.0254, r=0.0032):
    cap = lathe([(0, 0), (r * 0.96, 0), (r, 0.0006), (r, 0.0058), (r * 0.95, 0.0058), (0, 0.0058)], 48)
    return merge(cap.copy().t(0, 0, -L / 2), cap.copy().s(1, 1, -1).t(0, 0, L / 2))


def fuse_model(m, amps, band_mat):
    """Cartridge fuse BS1362 with coloured body band and printed rating ring."""
    body = fuse_mesh()
    caps = fuse_caps()
    band = tube(0.00305, 0.0029, 0.012, 48, z0=-0.006)
    ring = merge(*[box(0.0004, 0.0008, 0.002).t(0.00306 * math.cos(a), 0.00306 * math.sin(a), 0).r(0, 0, math.degrees(a)) for a in [TAU * k / 8 for k in range(int(amps) % 8 + 1)]])
    m.part(m.name, body, "ceramic", mass=0.003, extra=[(caps, "steel"), (band, band_mat)])


@model(44, "fuse_1a", "Fius katrij BS1362 1 A (satu objek).")
def fuse_1a(m):
    fuse_model(m, 1, "plastic_wht")


@model(45, "fuse_5a", "Fius katrij BS1362 5 A (satu objek, jalur merah ditandakan untuk pengecaman).")
def fuse_5a(m):
    fuse_model(m, 5, "plastic_red")


@model(46, "fuse_13a", "Fius katrij BS1362 13 A (satu objek, jalur coklat).")
def fuse_13a(m):
    fuse_model(m, 13, "plastic_brn")


# ------------------------------------------------------------------ #47
@model(47, "cable_3core", "Kabel fleksibel 3 teras 1.5 mm2 dilucutkan: sarung, penebat coklat/biru/hijau-kuning dan konduktor tembaga.")
def cable_3core(m):
    L = 0.30
    sheath = tube(0.0042, 0.0034, L, 96, z0=-L)
    sheath.r(0, 90, 0)  # along -X .. 0
    m.part("sheath", sheath.t(0, 0, 0), "plastic_wht", mass=0.03)
    cores = {"brown": (0.0016 * math.cos(math.radians(90)), 0.0016 * math.sin(math.radians(90))),
             "blue": (0.0016 * math.cos(math.radians(210)), 0.0016 * math.sin(math.radians(210))),
             "green_yellow": (0.0016 * math.cos(math.radians(330)), 0.0016 * math.sin(math.radians(330)))}
    ends = {"brown": (0.08, 0.012), "blue": (0.07, -0.012), "green_yellow": (0.09, 0.0)}
    copper_names = {"brown": "copper_brown", "blue": "copper_blue", "green_yellow": "copper_ge"}
    mats = {"brown": "plastic_brn", "blue": "plastic_blu", "green_yellow": "green_yellow"}
    for k, (y, z) in cores.items():
        ex, ey = ends[k]
        path = ml.bezier([(-L * 0.3, y, z), (0.0, y, z), (0.03, y + ey * 0.3, z), (ex, ey, z * 0.2)], 60)
        ins = sweep(path, 0.0014, 24)
        stripes = []
        if k == "green_yellow":
            stripe_m = ml.Mesh()
            for i in range(0, len(path) - 4, 6):
                stripe_m.add(sweep(path[i:i + 4], 0.00142, 24))
            stripes = [(stripe_m, "plastic_yel")]
        m.part(f"core_{k}", ins, mats[k], pivot=(0, y, z), extra=stripes)
        # stranded copper end: 7 strands twisted
        cu = ml.Mesh()
        tip = path[-1]
        d = ml._norm(ml._sub(path[-1], path[-6]))
        for s in range(7):
            pts = []
            for i in range(25):
                t = i / 24 * 0.010
                a = TAU * s / 6 + t * 900
                rr = 0 if s == 6 else 0.0006
                pts.append((tip[0] + d[0] * t, tip[1] + d[1] * t + rr * math.cos(a), tip[2] + d[2] * t + rr * math.sin(a)))
            cu.add(sweep(pts, 0.00025, 8))
        m.part(copper_names[k], cu, "copper", pivot=tip)


@model(48, "cable_drum", "Gulung kabel sambungan 25 m dengan soket 4 lubang: gelendong dan hujung kabel.")
def cable_drum(m):
    R = 0.15
    drum = merge(lathe([(0.03, -0.09), (R, -0.09), (R, -0.08), (0.06, -0.08), (0.06, 0.08), (R, 0.08), (R, 0.09), (0.03, 0.09)], 128, closed=True))
    wraps = ml.Mesh()
    for layer in range(5):
        rr = 0.066 + layer * 0.0085
        wraps.add(sweep(ml.helix(rr, 0.0085, 18, 48, -0.077), 0.004, 10))
    frame = merge(*[sweep([(s * 0.16, -0.10, -0.15), (s * 0.16, 0, 0), (s * 0.16, 0.10, -0.15)], 0.009, 12) for s in (-1, 1)],
                  sweep([(-0.16, 0, 0), (0.16, 0, 0)], 0.008, 12), sweep(ml.bezier([(-0.16, 0, 0.0), (0, 0, 0.25), (0.16, 0, 0)], 40), 0.012, 12))
    sock = rbox(0.12, 0.045, 0.05, 0.01, 4).t(0, -0.09 - 0.022, 0.0)
    for k in range(4):
        sock.add(rbox(0.022, 0.002, 0.022, 0.002, 1).t(-0.045 + k * 0.03, -0.135, 0))
    drum.r(0, 90, 0)
    wraps.r(0, 90, 0)
    m.part("drum", drum, "plastic_org", mass=4.5, extra=[(wraps, "plastic_org"), (frame, "steel_dark"), (sock.r(0, 0, 90).t(0.0, 0.0, 0), "plastic_blk")])
    ce = (0.0, 0.25, -0.12)
    plug = merge(rbox(0.05, 0.03, 0.055, 0.006, 4).t(0, 0, 0),
                 *[rbox(0.004, 0.006, 0.018, 0.0005, 1).t(x, 0.024, z) for x, z in ((0.011, 0.0), (-0.011, 0.0), (0.0, 0.0225))])
    lead = cable([(0, 0.15, 0.08), (0, 0.22, 0.03), (0, 0.25, -0.05), (0, 0.25, -0.09)], 0.0042)
    m.part("cable_end", plug.r(0, 0, 90).t(*ce), "plastic_wht", pivot=ce, joint=("prismatic", (0, 1, 0), 0, 3.0),
           extra=[(lead, "plastic_org")])


def plier_handles(jaw_shape="cutter", L=0.165):
    """Return (handle_a, handle_b) for a plier type tool lying in XY, jaws at +X."""
    out = []
    for s in (1, -1):
        h = ml.Mesh()
        jaw = []
        if jaw_shape == "cutter":
            jaw = [(0.0, 0.0), (0.035, 0.0), (0.040, s * 0.004), (0.02, s * 0.011), (0.0, s * 0.012)]
        else:  # stripper: flat jaw with graduated notches
            jaw = [(0.0, 0.0), (0.045, 0.0), (0.045, s * 0.008), (0.0, s * 0.011)]
        poly = jaw if s > 0 else jaw
        j = extrude(poly, 0.006, z0=-0.003 if s > 0 else -0.003)
        piv = cyl(0.009, 0.006, 32, z0=-0.003)
        arm_path = [(0.0, 0.0, 0.0), (-0.03, -s * 0.004, 0.0), (-0.08, s * 0.008, 0.0), (-L + 0.04, s * 0.022, 0.0)]
        arm = sweep(ml.bezier(arm_path, 40), 0.0045, 16)
        grip_path = ml.bezier([(-0.05, s * 0.004, 0), (-0.1, s * 0.013, 0), (-L, s * 0.026, 0)], 40)
        grip = sweep(grip_path, [0.0065 + 0.001 * math.sin(i / 40 * math.pi) for i in range(len(grip_path))], 24)
        if jaw_shape != "cutter":
            for k, d in enumerate((0.0008, 0.001, 0.0013, 0.0016, 0.002)):
                j.add(cyl(d, 0.0062, 16, z0=-0.0031).t(0.008 + k * 0.007, s * 0.0005, 0))
        out.append((merge(j, piv, arm), grip))
    return out


def plier_model(m, kind):
    (ma, ga), (mb, gb) = plier_handles(kind)
    mat = "plastic_red" if kind == "cutter" else "plastic_yel"
    m.part("handle_a", ga, mat, extra=[(ma, "steel_dark")], mass=0.1)
    m.part("handle_b", gb, mat, extra=[(mb, "steel_dark")], joint=("revolute", (0, 0, 1), -20, 0), mass=0.1)


@model(49, "side_cutter", "Pemotong sisi (side cutter) 160 mm: dua pemegang berengsel.")
def side_cutter(m):
    plier_model(m, "cutter")


@model(50, "wire_stripper", "Pelucut wayar 0.5-2.5 mm2 dengan takuk bertingkat: dua pemegang berengsel.")
def wire_stripper(m):
    plier_model(m, "stripper")


@model(51, "screwdriver", "Pemutar skru bertebat VDE 1000 V, mata rata 4 mm (satu objek).")
def screwdriver(m):
    def fl(th, r, z):
        if 0.02 < z < 0.10 and r > 0.012:
            return r * (1 - 0.06 * (math.cos(th * 6) > 0.5))
        return r
    handle = lathe([(0, 0), (0.010, 0), (0.014, 0.01), (0.0155, 0.03), (0.0155, 0.09), (0.013, 0.105), (0.008, 0.11), (0, 0.112)], 96, fl)
    shaft = cyl(0.0025, 0.10, 32, z0=-0.10)
    tip = loft([[(x, y, z) for x, y in ml.superellipse(w, t, 6, 24)] for w, t, z in ((0.005, 0.005, -0.10), (0.004, 0.0008, -0.115))])
    ins = tube(0.0033, 0.0025, 0.085, 32, z0=-0.09)
    m.part("screwdriver", handle, "plastic_red", mass=0.08, extra=[(merge(shaft, tip), "chrome"), (ins, "plastic_yel")])


# ------------------------------------------------------------------ #52
@model(52, "multimeter", "Multimeter digital: badan bersarung, suis putar, paparan LCD, prob merah dan hitam.")
def multimeter(m):
    W, H, T = 0.09, 0.18, 0.04
    body = rbox(W, H, T, 0.012, 6).t(0, 0, T / 2)
    holster = rbox(W + 0.008, H + 0.008, T * 0.6, 0.014, 6).t(0, 0, T * 0.3)
    jacks = merge(*[tube(0.006, 0.003, 0.003, 32, z0=T).t(-0.03 + k * 0.02, -0.075, 0) for k in range(4)])
    btns = merge(*[rbox(0.014, 0.008, 0.004, 0.002, 2).t(-0.03 + k * 0.02, 0.025, T) for k in range(4)])
    m.part("body", body, "plastic_gry", mass=0.35, extra=[(holster, "plastic_yel"), (jacks, "plastic_red"), (btns, "plastic_blk")])
    dp = (0, -0.025, T)
    dial = merge(knob(0.026, 0.006, 32), rbox(0.04, 0.008, 0.006, 0.003, 3).t(0, 0, 0.009),
                 extrude([(0.016, -0.002), (0.024, 0), (0.016, 0.002)], 0.001, z0=0.012))
    m.part("dial", dial.t(*dp), "plastic_blk", pivot=dp, joint=("revolute", (0, 0, 1), -150, 150),
           extra=[(gauge_ticks(0.038, 0.0001, 20, 300, 240).t(*dp), "plastic_wht")])
    dsp = (0, 0.058, T)
    lcd = merge(rbox(0.07, 0.04, 0.002, 0.002, 2).t(0, 0, 0.001))
    segs = ml.Mesh()
    for d in range(4):
        x0 = -0.025 + d * 0.016
        for (sx, sy, w, h) in ((0, 0.009, 0.008, 0.0015), (0, 0, 0.008, 0.0015), (0, -0.009, 0.008, 0.0015),
                               (-0.004, 0.0045, 0.0015, 0.008), (0.004, 0.0045, 0.0015, 0.008), (-0.004, -0.0045, 0.0015, 0.008), (0.004, -0.0045, 0.0015, 0.008)):
            segs.add(box(w, h, 0.0003).t(x0 + sx, sy, 0.0022))
    m.part("display", lcd.t(*dsp), "lcd", pivot=dsp, extra=[(segs.t(*dsp), "plastic_blk")])
    for nm, x, mat in (("probe_red", 0.06, "plastic_red"), ("probe_black", 0.085, "plastic_blk")):
        p = (x, -0.09, 0.012)
        pr = merge(lathe([(0, 0), (0.0045, 0), (0.0045, 0.08), (0.0065, 0.085), (0.0065, 0.09), (0.004, 0.095), (0.004, 0.11), (0, 0.11)], 48))
        tip = cone(0.0012, 0.0003, 0.025, 16, z0=-0.025)
        lead = cable([(0, 0, 0.11), (0.0, 0.0, 0.2), (-0.05, 0.08, 0.25), (-0.07 - (x - 0.06) * 0, 0.1, 0.0)], 0.0018)
        prb = merge(pr).r(90, 0, 0).t(*p)
        m.part(nm, prb, mat, pivot=p, extra=[(tip.r(90, 0, 0).t(*p), "chrome")])


# ------------------------------------------------------------------ #53
def faceplate(w=0.086, h=0.086, t=0.009):
    plate = rbox(w, h, t, 0.004, 5).map(lambda p: (p[0], p[1], p[2] if p[2] < 0 else p[2] * (1 - 0.3 * max(abs(p[0]) / (w / 2), abs(p[1]) / (h / 2)) ** 6)))
    return plate.t(0, 0, t / 2)


@model(53, "wall_socket_13a", "Soket dinding 13 A BS1363 bersuis: plat muka dan suis rocker.")
def wall_socket_13a(m):
    p = faceplate(0.086, 0.086)
    for x, y, w, h in ((0.011, 0.0, 0.0045, 0.008), (-0.011, 0.0, 0.0045, 0.008), (0.0, 0.0225, 0.0085, 0.0045)):
        p.add(rbox(w, h, 0.002, 0.0005, 1).t(x - 0.012, y - 0.012, 0.0085))
    screws = merge(*[screw_head(0.007, 0.0015, "slot").t(s * 0.03, 0.03, 0.009) for s in (-1, 1)])
    m.part("plate", p, "plastic_wht", mass=0.12, extra=[(screws, "chrome")])
    rp = (0.026, -0.02, 0.009)
    r = rocker(0.012, 0.022, 0.005)
    m.part("rocker", r.t(*rp), "plastic_wht", pivot=rp, joint=("revolute", (1, 0, 0), -8, 8),
           extra=[(rbox(0.004, 0.004, 0.0004, 0.001, 1).t(rp[0], rp[1] + 0.006, rp[2] + 0.006), "led_red")])


# ------------------------------------------------------------------ #54
def din_rail(L):
    poly = [(-0.0175, 0), (-0.0125, 0), (-0.0125, 0.0075), (0.0125, 0.0075), (0.0125, 0), (0.0175, 0), (0.0175, 0.001),
            (0.0135, 0.001), (0.0135, 0.0085), (-0.0135, 0.0085), (-0.0135, 0.001), (-0.0175, 0.001)]
    return extrude(poly, L).r(0, 90, 0).r(0, 0, 0)


def busbar(n, pitch=0.012):
    bar = rbox(n * pitch + 0.01, 0.008, 0.008, 0.001, 1)
    for k in range(n):
        bar.add(screw_head(0.005, 0.0015, "slot").t(-n * pitch / 2 + pitch * (k + 0.5), 0, 0.004))
    return bar


def consumer_unit(m, n_mcb, with_rccb, main_name=None, W=0.30, H=0.28, D=0.11, door=True):
    shell = ml.Mesh()
    t = 0.0015
    shell.add(box(W, H, t).t(0, 0, t / 2))
    for s in (-1, 1):
        shell.add(box(W, t, D).t(0, s * (H / 2 - t / 2), D / 2))
        shell.add(box(t, H, D).t(s * (W / 2 - t / 2), 0, D / 2))
    knock = merge(*[tube(0.012, 0.010, 0.0016, 32).r(90, 0, 0).t(-0.1 + k * 0.05, H / 2, 0.04) for k in range(5)])
    rail = din_rail(W - 0.02).t(0, 0.0, 0.03)
    escutcheon = merge(box(W - 0.01, 0.10, 0.002).t(0, 0.075, 0.094), box(W - 0.01, 0.10, 0.002).t(0, -0.075, 0.094))
    m.part("box", shell, "paint_white", mass=3.0, extra=[(knock, "paint_white"), (rail, "steel"), (escutcheon, "plastic_wht")])
    if door:
        dp = (-W / 2, 0, D)
        d = merge(rbox(W, H, 0.006, 0.003, 2).t(W / 2, 0, 0.003),
                  rbox(W * 0.6, 0.08, 0.004, 0.003, 2).t(W / 2, 0, 0.0075))
        win = rbox(W * 0.6 - 0.004, 0.076, 0.002, 0.002, 1).t(W / 2, 0, 0.0095)
        latch = rbox(0.012, 0.03, 0.008, 0.003, 2).t(W - 0.012, 0, 0.008)
        m.part("door", d.t(*dp), "paint_white", pivot=dp, joint=("revolute", (0, 1, 0), -110, 0),
               extra=[(win.t(*dp), "glass"), (latch.t(*dp), "plastic_gry")])
    x = -W / 2 + 0.03
    face = 0.03 + 0.0085
    if main_name:
        mmesh = _mcb_on_rail(0.036, x + 0.018, face)
        m.part(main_name, mmesh, "plastic_wht", pivot=(x + 0.018, 0, face), parent="box",
               extra=[(_mcb_toggle(0.036, x + 0.018, face), "plastic_red")])
        x += 0.036 + 0.002
    if with_rccb:
        m.part("rccb", _mcb_on_rail(0.036, x + 0.018, face), "plastic_wht", pivot=(x + 0.018, 0, face),
               extra=[(_mcb_toggle(0.036, x + 0.018, face), "plastic_blu"),
                      (rbox(0.008, 0.006, 0.004, 0.002, 1).t(x + 0.028, -0.02, face + 0.066), "plastic_yel")])
        x += 0.036 + 0.002
    for k in range(n_mcb):
        cx = x + 0.009
        m.part(f"mcb_{k + 1}", _mcb_on_rail(0.018, cx, face), "plastic_wht", pivot=(cx, 0, face),
               extra=[(_mcb_toggle(0.018, cx, face), "plastic_blk")])
        x += 0.018
    return face


def _mcb_on_rail(w, cx, face, h=0.085, d=0.065):
    body = rbox(w, h, d, 0.002, 3).t(0, 0, d / 2)
    nose = rbox(w * 0.98, h * 0.5, 0.012, 0.0015, 3).t(0, 0, d + 0.006)
    body.add(nose)
    for s in (-1, 1):
        body.add(screw_head(0.006, 0.0015, "cross").t(0, s * h * 0.40, d))
        body.add(tube(0.004, 0.0025, 0.002, 24).t(0, s * h * 0.40, d - 0.001))
    body.add(rbox(w * 0.8, 0.006, 0.001, 0.0005, 1).t(0, -h * 0.30, d + 0.0005))
    return body.t(cx, 0, face)


def _mcb_toggle(w, cx, face, d=0.065):
    return rbox(w * 0.55, 0.012, 0.014, 0.002, 3).r(-20, 0, 0).t(cx, 0.006, face + d + 0.016)


@model(54, "db_box", "Kotak agihan (DB) latihan: kotak, pintu, 6 MCB, RCCB, terminal L keluar, bar neutral dan bar bumi.")
def db_box(m):
    face = consumer_unit(m, 6, True)
    tp = (0.10, -0.10, 0.01)
    m.part("term_l_out", merge(*[terminal_screw(0.005, (0.01, 0.012, 0.012)).t(k * 0.012, 0, 0) for k in range(3)]).t(*tp), "brass", pivot=tp)
    np_ = (-0.05, -0.115, 0.012)
    m.part("term_n_bar", busbar(8).t(*np_), "brass", pivot=np_, extra=[(rbox(0.11, 0.012, 0.008, 0.001, 1).t(np_[0], np_[1], np_[2] - 0.008), "plastic_blu")])
    ep = (-0.05, 0.115, 0.012)
    m.part("term_e_bar", busbar(8).t(*ep), "brass", pivot=ep, extra=[(rbox(0.11, 0.012, 0.008, 0.001, 1).t(ep[0], ep[1], ep[2] - 0.008), "green_yellow")])


# ------------------------------------------------------------------ #55
@model(55, "heater_1000w", "Pemanas perolakan 1000 W: badan dengan gril dan elemen pemanas.")
def heater_1000w(m):
    W, H, D = 0.45, 0.40, 0.10
    body = rbox(W, D, H, 0.02, 5).t(0, 0, H / 2 + 0.03)
    for k in range(18):
        body.add(rbox(W * 0.8, 0.004, 0.006, 0.002, 2).t(0, -D / 2 - 0.001, 0.30 + k * 0.006 * 1.6 - 0.0))
    feet = merge(*[rbox(0.08, 0.20, 0.03, 0.01, 3).t(s * 0.17, 0, 0.015) for s in (-1, 1)])
    knobs = merge(knob(0.014, 0.012).r(0, 90, 0).t(W / 2, 0.0, 0.32), knob(0.014, 0.012).r(0, 90, 0).t(W / 2, 0.0, 0.26))
    m.part("body", body, "paint_white", mass=3.2, extra=[(feet, "plastic_gry"), (knobs, "plastic_blk")])
    el = ml.Mesh()
    path = []
    for k in range(9):
        y = 0.0
        x0, x1 = -0.17, 0.17
        z = 0.08 + k * 0.022
        path += [(x0 if k % 2 == 0 else x1, y, z), (x1 if k % 2 == 0 else x0, y, z)]
    el.add(sweep(ml.bezier(path, 400), 0.004, 12))
    fins_ = merge(*[box(0.002, 0.04, 0.2).t(-0.16 + k * 0.01, 0, 0.17) for k in range(33)])
    m.part("element", el, "copper", pivot=(0, 0, 0.17), extra=[(fins_, "alu")])


@model(56, "wiring_board", "Papan pendawaian latihan 1.2 x 0.9 m dengan trunking rendah dan tinggi.")
def wiring_board(m):
    board = rbox(1.2, 0.018, 0.9, 0.003, 2).t(0, 0, 0.45 + 0.6)
    frame = merge(*[rbox(0.04, 0.4, 0.04, 0.004, 2).t(s * 0.55, 0.1, 0.02) for s in (-1, 1)],
                  *[rbox(0.04, 0.04, 1.5, 0.004, 2).t(s * 0.55, 0.03, 0.75) for s in (-1, 1)])
    holes = merge(*[cyl(0.002, 0.002, 8).r(90, 0, 0).t(-0.55 + i * 0.05, -0.0095, 0.65 + j * 0.05) for i in range(23) for j in range(17)])
    m.part("board", board, "wood", mass=12, extra=[(frame, "steel_dark"), (holes, "wood_dark")])
    def trunk(L, w=0.04, h=0.025):
        base = merge(box(L, 0.001, w).t(0, 0, 0), box(L, h, 0.0012).t(0, -h / 2, w / 2), box(L, h, 0.0012).t(0, -h / 2, -w / 2))
        lid = merge(box(L, 0.0012, w + 0.002).t(0, -h, 0), box(L, 0.004, 0.001).t(0, -h + 0.002, w / 2 + 0.001), box(L, 0.004, 0.001).t(0, -h + 0.002, -w / 2 - 0.001))
        return merge(base, lid)
    m.part("trunking_low", trunk(1.1).t(0, -0.0095, 0.75), "plastic_wht", pivot=(0, -0.0095, 0.75))
    m.part("trunking_high", trunk(1.1).t(0, -0.0095, 1.35), "plastic_wht", pivot=(0, -0.0095, 1.35))


@model(57, "switch_1way", "Suis lampu 1 gang 1 hala: plat, rocker, terminal COM dan L1, kotak belakang.")
def switch_1way(m):
    p = faceplate()
    p.add(rbox(0.026, 0.042, 0.002, 0.002, 2).t(0, 0, 0.0085))
    screws = merge(*[screw_head(0.007, 0.0015, "slot").t(s * 0.03, 0, 0.009) for s in (-1, 1)])
    m.part("plate", p, "plastic_wht", mass=0.06, extra=[(screws, "chrome")])
    m.part("rocker", rocker(0.022, 0.038, 0.006).t(0, 0, 0.009), "plastic_wht", pivot=(0, 0, 0.009), joint=("revolute", (1, 0, 0), -8, 8))
    for nm, x in (("term_com", -0.008), ("term_l1", 0.008)):
        p_ = (x, 0.012, -0.012)
        m.part(nm, terminal_screw(0.005, (0.008, 0.008, 0.008)).r(180, 0, 0).t(*p_), "brass", pivot=p_)
    bb = merge(box(0.075, 0.075, 0.0015).t(0, 0, -0.035), *[box(0.075, 0.0015, 0.035).t(0, s * 0.037, -0.0175) for s in (-1, 1)],
               *[box(0.0015, 0.075, 0.035).t(s * 0.037, 0, -0.0175) for s in (-1, 1)],
               *[tube(0.004, 0.0018, 0.03, 24).t(s * 0.03, 0, -0.033) for s in (-1, 1)])
    m.part("back_box", bb, "paint_grey", pivot=(0, 0, -0.035))


@model(58, "ceiling_rose", "Ros siling dengan lampu tergantung: tapak, penutup, terminal L/N/E, kabel loket, pemegang lampu.")
def ceiling_rose(m):
    base = lathe([(0, 0), (0.045, 0), (0.045, -0.006), (0.04, -0.012), (0, -0.012)], 96)
    base.add(merge(*[box(0.002, 0.05, 0.008).t(x, 0, -0.016) for x in (-0.01, 0.01)]))
    m.part("base", base, "plastic_wht", mass=0.05)
    cov = lathe([(0.0, -0.005), (0.043, -0.005), (0.043, -0.03), (0.02, -0.04), (0.006, -0.042), (0.006, -0.045), (0, -0.045)], 96,
                lambda th, r, z: r * (1 + 0.01 * (math.cos(th * 40) > 0)) if r > 0.04 and z < -0.01 else r)
    m.part("cover", cov, "plastic_wht", pivot=(0, 0, -0.005), joint=("revolute", (0, 0, 1), 0, 720))
    for nm, x in (("term_l", 0.014), ("term_n", -0.014), ("term_e", 0.0)):
        p = (x, 0.012 if nm != "term_e" else -0.015, -0.012)
        m.part(nm, terminal_screw(0.0045, (0.008, 0.008, 0.008)).r(180, 0, 0).t(*p), "brass", pivot=p)
    pend = cable([(0, 0, -0.045), (0, 0, -0.2), (0.0, 0.0, -0.45)], 0.0035)
    m.part("pendant", pend, "plastic_wht", pivot=(0, 0, -0.045), joint=("revolute", (1, 0, 0), -10, 10))
    lh = lathe([(0, -0.45), (0.007, -0.45), (0.016, -0.46), (0.016, -0.51), (0.018, -0.512), (0.018, -0.52), (0.014, -0.52), (0.014, -0.512), (0, -0.512)], 64,
               lambda th, r, z: r * (1 + 0.02 * math.cos(th * 30)) if -0.505 < z < -0.47 and r > 0.015 else r)
    m.part("lamp_holder", lh, "plastic_wht", pivot=(0, 0, -0.45), parent="pendant")


@model(59, "bulb_led", "Mentol LED A60 9 W E27: kaca berfrost dan tapak skru.")
def bulb_led(m):
    prof = [(0, 0.115)] + [(0.030 * math.sin(math.radians(a)), 0.085 + 0.030 * math.cos(math.radians(a))) for a in range(10, 100, 10)]
    prof = [(0, 0.115)]
    for k in range(1, 19):
        a = math.radians(k * 10)
        prof.append((0.030 * math.sin(a), 0.085 + 0.030 * math.cos(a)))
    prof += [(0.024, 0.050), (0.019, 0.040)]
    glass = lathe(list(reversed([(0.019, 0.040)] + prof[1:-1] + [(0, 0.115)])), 96)
    glass = lathe([(0, 0.040), (0.019, 0.040), (0.024, 0.050)] + list(reversed(prof[1:-2])) + [(0, 0.115)], 96)
    m.part("glass", glass, "glass_frost", pivot=(0, 0, 0.04), mass=0.02)
    def thread(th, r, z):
        if 0.004 < z < 0.024:
            return r + 0.0009 * math.sin(th + z / 0.0036 * TAU)
        return r
    base = lathe([(0, 0), (0.004, 0), (0.005, 0.002), (0.008, 0.003), (0.0128, 0.004)] + [(0.0130, 0.004 + 0.0005 * k) for k in range(41)] + [(0.017, 0.026), (0.019, 0.040), (0, 0.040)], 96, thread)
    tip = cyl(0.004, 0.0015, 24, z0=-0.0005)
    m.part("base", base, "alu", extra=[(tip, "brass"), (tube(0.0175, 0.013, 0.012, 64, z0=0.026), "plastic_wht")])


# ------------------------------------------------------------------ #60
@model(60, "generator_portable", "Generator mudah alih petrol 3 kVA: rangka, enjin, tangki, penutup tangki, tali tarik, suis, soket keluaran, pendikit, ekzos.")
def generator_portable(m):
    frame = ml.Mesh()
    L, W, H = 0.60, 0.45, 0.45
    for s in (-1, 1):
        frame.add(sweep(ml.bezier([(-L / 2, s * W / 2, 0.02), (-L / 2, s * W / 2, H), (L / 2, s * W / 2, H), (L / 2, s * W / 2, 0.02)], 60), 0.0125, 16))
        frame.add(sweep([(-L / 2, s * W / 2, 0.02), (L / 2, s * W / 2, 0.02)], 0.0125, 16))
    for x in (-L / 2 + 0.03, L / 2 - 0.03):
        frame.add(sweep([(x, -W / 2, 0.06), (x, W / 2, 0.06)], 0.01, 12))
    frame.add(merge(*[cyl(0.03, 0.02, 32, z0=-0.01).t(sx * 0.25, sy * 0.18, 0) for sx in (-1, 1) for sy in (-1, 1)]))
    m.part("frame", frame, "steel_dark", mass=8)
    eng = rbox(0.24, 0.26, 0.20, 0.02, 3).t(-0.10, 0, 0.17)
    for k in range(10):
        eng.add(rbox(0.18, 0.003, 0.06, 0.002, 1).t(-0.10, -0.02 + k * 0.006 - 0.03, 0.30))
    alt = cyl(0.11, 0.20, 96, bevel=0.01).r(0, 90, 0).t(0.15, 0, 0.17)
    for k in range(24):  # cooling ribs around the alternator
        alt.add(rbox(0.16, 0.006, 0.008, 0.002, 1).t(0, 0, 0.113).r(360.0 * k / 24, 0, 0).t(0.15, 0, 0.17))
    shroud = rbox(0.18, 0.06, 0.18, 0.015, 3).t(-0.10, 0.15, 0.17)
    m.part("engine", eng, "paint_grey", mass=25, extra=[(alt, "paint_red"), (shroud, "paint_red")])
    tank = rbox(0.44, 0.30, 0.10, 0.04, 6).t(0, 0, H - 0.04)
    gauge = merge(cyl(0.02, 0.004, 48, z0=0).t(0.12, 0, H + 0.01))
    m.part("tank", tank, "paint_red", mass=3, extra=[(gauge, "lens_clear")])
    fc = (-0.10, 0, H + 0.01)
    m.part("fuel_cap", screw_cap(0.035, 0.025).t(*fc), "plastic_blk", pivot=fc, joint=("revolute", (0, 0, 1), 0, 720))
    ph = (-0.10, 0.185, 0.17)
    pull = merge(rbox(0.09, 0.02, 0.022, 0.009, 4), sweep([(0, -0.005, 0), (0, -0.01, 0)], 0.002, 8))
    m.part("pull_handle", pull.t(*ph), "plastic_blk", pivot=ph, joint=("prismatic", (0, 1, 0), 0, 0.8))
    panel = (0.24, -0.20, 0.25)
    m.part("switch", rocker(0.02, 0.03, 0.008).r(90, 0, 0).t(*panel), "plastic_red", pivot=panel, joint=("revolute", (1, 0, 0), -10, 10))
    sp = (0.24 - 0.08, -0.20, 0.25)
    sock = faceplate(0.07, 0.07, 0.006)
    for x, y, w, h in ((0.011, 0.0, 0.0045, 0.008), (-0.011, 0.0, 0.0045, 0.008), (0.0, 0.0225, 0.0085, 0.0045)):
        sock.add(rbox(w, h, 0.002, 0.0005, 1).t(x, y - 0.01, 0.0055))
    m.part("output_socket", sock.r(90, 0, 0).t(*sp), "plastic_blk", pivot=sp)
    tp = (-0.20, -0.14, 0.27)
    m.part("throttle", merge(cyl(0.004, 0.03, 16).r(90, 0, 0), rbox(0.04, 0.01, 0.012, 0.004, 3).t(0.02, -0.015, 0)).t(*tp), "plastic_blk",
           pivot=tp, joint=("revolute", (0, 1, 0), -40, 0))
    ep = (-0.24, -0.10, 0.22)
    muf = merge(cyl(0.05, 0.16, 64, bevel=0.01).r(90, 0, 0), cyl(0.012, 0.06, 32).r(0, 90, 0).t(-0.06, -0.06, 0))
    guard = merge(*[sweep([(-0.03, -0.08 + k * 0.03, 0.055), (-0.03, -0.08 + k * 0.03, -0.055)], 0.002, 6) for k in range(6)])
    m.part("exhaust", muf.t(*ep), "steel_dark", pivot=ep, extra=[(guard.t(*ep), "chrome")])


def screw_cap(r, h, ridges=40):
    return lathe([(0, 0), (r, 0), (r, h * 0.9), (r * 0.92, h), (0, h)], 96,
                 lambda th, rr, z: rr * (1 - 0.04 * (math.cos(th * ridges) > 0.3)) if rr > r * 0.9 and z < h * 0.9 else rr)


def enclosure(W, H, D, mat_mesh_only=False):
    shell = rbox(W, D, H, 0.006, 3).t(0, 0, H / 2)
    glands = merge(*[merge(cyl(0.010, 0.012, 32, z0=-0.012), ml.hexnut(0.022, 0.01).t(0, 0, -0.017)).t(x, 0, 0) for x in (-W / 4, 0, W / 4)])
    return shell, glands


@model(61, "changeover_switch", "Suis tukar ganti (changeover) 63 A 4 kutub TNB/Generator: kotak, tuil, terminal masuk TNB, masuk generator dan keluar.")
def changeover_switch(m):
    W, H, D = 0.20, 0.28, 0.12
    shell, gl = enclosure(W, H, D)
    label = rbox(0.12, 0.002, 0.04, 0.003, 1).t(0, -D / 2 - 0.001, 0.22)
    m.part("box", shell, "paint_grey", mass=2.5, extra=[(gl, "plastic_blk"), (label, "paper_label")])
    lp = (0, -D / 2, 0.14)
    lever = merge(cyl(0.03, 0.02, 48).r(90, 0, 0).t(0, -0.01, 0), rbox(0.02, 0.02, 0.09, 0.008, 4).t(0, -0.03, 0.04), sphere(0.014, 24).t(0, -0.03, 0.085))
    m.part("lever", lever.t(*lp), "plastic_red", pivot=lp, joint=("revolute", (0, 1, 0), -90, 90))
    for nm, z in (("term_in_tnb", 0.24), ("term_in_gen", 0.20), ("term_out", 0.05)):
        p = (0.0, 0.01, z)
        blk = merge(*[terminal_screw(0.006, (0.014, 0.014, 0.012)).r(-90, 0, 0).t(-0.03 + k * 0.02, 0, 0) for k in range(4)])
        m.part(nm, blk.t(*p), "brass", pivot=p)


@model(62, "house_db_main", "Papan agihan rumah: kotak, suis utama dan 6 MCB.")
def house_db_main(m):
    consumer_unit(m, 6, False, main_name="main_switch", door=False)


@model(63, "meter_tnb", "Meter elektrik pintar TNB fasa tunggal: kotak dan paparan.")
def meter_tnb(m):
    W, H, D = 0.13, 0.20, 0.075
    body = rbox(W, D, H, 0.01, 4).t(0, 0, H / 2)
    cover = rbox(W - 0.01, 0.004, 0.06, 0.004, 2).t(0, -D / 2 - 0.001, 0.025)
    seal = merge(sweep(ml.bezier([(0.04, -D / 2 - 0.003, 0.05), (0.05, -D / 2 - 0.02, 0.0), (0.06, -D / 2 - 0.004, -0.02)], 30), 0.0007, 8),
                 rbox(0.006, 0.004, 0.008, 0.002, 2).t(0.05, -D / 2 - 0.02, 0.0))
    btn = push_button(0.006, 0.003).r(90, 0, 0).t(0.04, -D / 2, 0.11)
    leds = merge(rbox(0.004, 0.002, 0.004, 0.001, 1).t(-0.04, -D / 2 - 0.001, 0.09))
    m.part("box", body, "plastic_gry", mass=0.9, extra=[(cover, "plastic_blk"), (seal, "steel"), (btn, "plastic_blk"), (leds, "led_red")])
    dp = (0, -D / 2, 0.14)
    disp = rbox(0.07, 0.004, 0.03, 0.002, 2).t(*dp)
    segs = ml.Mesh()
    for d in range(6):
        x0 = -0.028 + d * 0.011
        for (sx, sz, w, h) in ((0, 0.007, 0.006, 0.0012), (0, 0, 0.006, 0.0012), (0, -0.007, 0.006, 0.0012),
                               (-0.003, 0.0035, 0.0012, 0.006), (0.003, -0.0035, 0.0012, 0.006)):
            segs.add(box(w, 0.0004, h).t(x0 + sx, -0.0022, sz))
    m.part("display", disp, "lcd", pivot=dp, extra=[(segs.t(*dp), "plastic_blk")])


@model(64, "fuel_can", "Tin minyak petrol 10 L berlogam: tin, penutup dan muncung.")
def fuel_can(m):
    W, D, H = 0.25, 0.14, 0.32
    can = rbox(W, D, H, 0.015, 5).t(0, 0, H / 2)
    for s in (-1, 1):
        can.add(extrude([(-0.08, -0.12), (0.08, 0.12), (0.06, 0.12), (-0.1, -0.12)], 0.004).r(90, 0, 0).t(0, s * D / 2, H / 2))
    can.add(merge(*[rbox(0.03, 0.02, 0.02, 0.005, 2).t(x, 0, H + 0.01) for x in (-0.08, 0.0)]))
    can.add(sweep([(-0.10, 0, H + 0.02), (-0.10, 0, H + 0.05), (0.02, 0, H + 0.05), (0.02, 0, H + 0.02)], 0.008, 12))
    m.part("can", can, "paint_red", mass=1.6)
    cp = (0.08, 0, H)
    m.part("cap", screw_cap(0.024, 0.02).t(*cp), "paint_red", pivot=cp, joint=("revolute", (0, 0, 1), 0, 720))
    sp = (0.08, 0, H + 0.022)
    spout = merge(sweep(ml.bezier([(0, 0, 0), (0, 0, 0.06), (0.05, 0, 0.18), (0.1, 0, 0.24)], 40), 0.011, 24),
                  torus(0.011, 0.002, 24, 8).r(0, 30, 0).t(0.1, 0, 0.24))
    m.part("spout", spout.t(*sp), "plastic_yel", pivot=sp, joint=("prismatic", (0, 0, 1), 0, 0.05))


@model(65, "pv_panel", "Panel solar monokristal 400 W (1.72 x 1.13 m, 60 sel x2 half-cut): panel, bingkai, kotak simpang, penyambung MC4 +/-.")
def pv_panel(m):
    L, W, T = 1.722, 1.134, 0.035
    cells = ml.Mesh()
    bus = ml.Mesh()
    nc, nr = 6, 20
    cw, ch = (W - 0.04) / nc, (L - 0.04) / nr
    for i in range(nc):
        for j in range(nr):
            x = -W / 2 + 0.02 + (i + 0.5) * cw
            y = -L / 2 + 0.02 + (j + 0.5) * ch
            cells.add(rbox(cw - 0.003, ch - 0.003, 0.0006, 0.004, 1).t(x, y, T - 0.002))
            for b in range(-4, 5):
                bus.add(box(0.0008, ch - 0.004, 0.0002).t(x + b * cw / 10, y, T - 0.0016))
    glass = box(W - 0.02, L - 0.02, 0.0032).t(0, 0, T - 0.0035)
    back = box(W - 0.02, L - 0.02, 0.0005).t(0, 0, T - 0.006)
    m.part("panel", glass, "glass", mass=19, extra=[(cells, "pv_cell"), (bus, "chrome"), (back, "plastic_wht")])
    fr = ml.Mesh()
    prof = [(0, 0), (0.035, 0), (0.035, 0.002), (0.004, 0.002), (0.004, T - 0.008), (0.012, T - 0.008), (0.012, T), (0, T)]
    for (ax, length, off, rot) in (("x", W, L / 2, 0), ("x", W, -L / 2, 180), ("y", L, W / 2, 90), ("y", L, -W / 2, 270)):
        e = extrude([(p[0] - 0.0, p[1]) for p in prof], length).r(90, 0, 0).r(0, 0, 90)
        e = loft([[(x - length / 2, -px, pz) for px, pz in prof], [(length / 2, -px, pz) for px, pz in prof]] if False else
                 [[(-length / 2, -px, pz) for px, pz in prof], [(length / 2, -px, pz) for px, pz in prof]])
        e.r(0, 0, rot).t(*((0, off, 0) if ax == "x" else (off, 0, 0)))
        fr.add(e)
    m.part("frame", fr, "alu")
    jb = (0, L / 2 - 0.15, 0.0)
    m.part("junction_box", rbox(0.12, 0.08, 0.02, 0.006, 3).t(jb[0], jb[1], -0.01), "plastic_blk", pivot=jb)
    for nm, x, mat in (("mc4_pos", 0.15, "plastic_blk"), ("mc4_neg", -0.15, "plastic_blk")):
        p = (x, L / 2 - 0.35, -0.02)
        body = merge(lathe([(0, 0), (0.008, 0), (0.0095, 0.01), (0.0095, 0.04), (0.007, 0.045), (0, 0.045)], 48),
                     rbox(0.02, 0.004, 0.012, 0.001, 1).t(0, 0.0095, 0.02)).r(90, 0, 0)
        lead = cable([(0.0, 0.0, 0.0), (x * 0.3, 0.1, 0.005), (0.0, 0.2, 0.0)], 0.003).t(0, 0, 0)
        lead = cable([(x * 0.7 - x, 0.2, 0.01), (0, 0.06, 0.005), (0, 0.0, 0)], 0.003)
        ring = tube(0.0097, 0.0095, 0.004, 48).r(90, 0, 0).t(0, -0.02, 0)
        m.part(nm, body.t(*p), mat, pivot=p, extra=[(lead.t(*p), "plastic_blk"), (ring.t(*p), "plastic_red" if "pos" in nm else "plastic_blu")])


@model(66, "pv_mount", "Rak pemasangan PV bumbung rata: tapak dan pendakap condong 15 darjah.")
def pv_mount(m):
    base = ml.Mesh()
    for x in (-0.5, 0.5):
        base.add(rbox(0.04, 1.4, 0.04, 0.003, 2).t(x, 0, 0.02))
        base.add(merge(*[rbox(0.25, 0.25, 0.08, 0.01, 2).t(x, y, -0.04) for y in (-0.6, 0.6)]))
    base.add(merge(*[rbox(1.04, 0.04, 0.04, 0.003, 2).t(0, y, 0.02) for y in (-0.65, 0.65)]))
    m.part("base", base, "alu", mass=12, extra=[])
    tp = (0, -0.65, 0.04)
    br = ml.Mesh()
    ang = 15
    for x in (-0.5, 0.5):
        br.add(rbox(0.04, 1.75, 0.04, 0.003, 2).t(x, 0.875, 0.02))
        br.add(rbox(0.04, 0.04, 0.45, 0.003, 2).r(-ang, 0, 0).t(x, 1.28, -0.20))
    for y in (0.2, 1.55):
        br.add(rbox(1.2, 0.04, 0.03, 0.003, 2).t(0, y, 0.055))
        br.add(merge(*[rbox(0.05, 0.04, 0.02, 0.003, 2).t(s * 0.55, y, 0.08) for s in (-1, 1)]))
    br.r(ang, 0, 0).t(*tp)
    m.part("tilt_bracket", br, "alu", pivot=tp, joint=("revolute", (1, 0, 0), -15, 20))


@model(67, "dc_isolator", "Pemencil DC 1000 V 32 A untuk PV: kotak, pemegang putar, terminal masuk +/- dan keluar.")
def dc_isolator(m):
    W, H, D = 0.12, 0.16, 0.10
    shell, gl = enclosure(W, H, D)
    m.part("box", shell, "plastic_gry", mass=0.6, extra=[(gl, "plastic_blk"), (rbox(0.07, 0.002, 0.02, 0.002, 1).t(0, -D / 2 - 0.001, 0.13), "paper_label")])
    hp = (0, -D / 2, 0.08)
    h = merge(cyl(0.032, 0.006, 64).r(90, 0, 0).t(0, -0.003, 0), rbox(0.075, 0.024, 0.02, 0.008, 4).t(0, -0.016, 0))
    m.part("handle", h.t(*hp), "plastic_red", pivot=hp, joint=("revolute", (0, 1, 0), 0, 90),
           extra=[(cyl(0.034, 0.002, 64).r(90, 0, 0).t(hp[0], hp[1] + 0.0005, hp[2]), "plastic_yel")])
    for nm, x, z in (("term_pos_in", -0.025, 0.13), ("term_neg_in", 0.025, 0.13), ("term_out", 0.0, 0.03)):
        p = (x, 0.01, z)
        blk = terminal_screw(0.005, (0.016, 0.016, 0.012)).r(-90, 0, 0)
        if nm == "term_out":
            blk = merge(blk.t(-0.025, 0, 0), terminal_screw(0.005, (0.016, 0.016, 0.012)).r(-90, 0, 0).t(0.025, 0, 0))
        m.part(nm, blk.t(*p), "brass", pivot=p)


@model(68, "inverter", "Penyongsang (inverter) grid-tie 5 kW: kotak bersirip dan paparan.")
def inverter(m):
    W, H, D = 0.42, 0.52, 0.18
    body = rbox(W, D, H, 0.02, 5).t(0, 0, H / 2)
    sinks = merge(*[box(0.003, 0.04, H - 0.06).t(-W / 2 + 0.03 + k * 0.012, D / 2 + 0.02, H / 2) for k in range(31)])
    glands = merge(*[merge(cyl(0.008, 0.012, 24, z0=-0.012), ml.hexnut(0.018, 0.008).t(0, 0, -0.014)).t(-0.15 + k * 0.05, 0, 0) for k in range(7)])
    leds = merge(*[cyl(0.004, 0.002, 16).r(90, 0, 0).t(-0.04 + k * 0.03, -D / 2 - 0.001, 0.30) for k in range(3)])
    m.part("box", body, "paint_white", mass=22, extra=[(sinks, "alu"), (glands, "plastic_blk"), (leds, "led_green")])
    dp = (0, -D / 2, 0.38)
    disp = rbox(0.10, 0.004, 0.06, 0.003, 2).t(*dp)
    bezel = rbox(0.12, 0.003, 0.08, 0.006, 3).t(dp[0], dp[1] + 0.001, dp[2])
    m.part("display", disp, "lcd", pivot=dp, extra=[(bezel, "plastic_blk")])


@model(69, "tree_shadow", "Pokok teduhan 7 m untuk soalan bayang pada panel solar (satu objek).")
def tree_shadow(m):
    rnd = random.Random(69)
    trunk = sweep(ml.bezier([(0, 0, 0), (0.1, 0.0, 1.5), (-0.05, 0.05, 3.0), (0.0, 0.0, 3.6)], 40),
                  [0.25 - 0.13 * k / 41 for k in range(41)], 24)
    trunk.add(lathe([(0, 0), (0.45, 0), (0.25, 0.4), (0, 0.4)], 24,
                    lambda th, r, z: r * (1 + 0.25 * max(0, math.cos(th * 5)) * (1 - z / 0.4))))
    branches = ml.Mesh()
    for k in range(7):
        a = TAU * k / 7 + rnd.uniform(-0.3, 0.3)
        z0 = 2.4 + rnd.uniform(0, 1.0)
        L = rnd.uniform(1.4, 2.2)
        branches.add(sweep(ml.bezier([(0, 0, z0), (math.cos(a) * L * 0.5, math.sin(a) * L * 0.5, z0 + 0.6), (math.cos(a) * L, math.sin(a) * L, z0 + 1.2)], 20),
                           [0.09 - 0.06 * i / 21 for i in range(21)], 12))
    canopy = ml.Mesh()
    for k in range(26):
        a = rnd.uniform(0, TAU)
        r = rnd.uniform(0, 2.0)
        c = (r * math.cos(a), r * math.sin(a), rnd.uniform(4.2, 6.2))
        rad = rnd.uniform(0.9, 1.5)
        blob = sphere(rad, 32).map(lambda p, s=rnd.random(): (p[0] * (1 + 0.12 * math.sin(p[2] * 7 + s * 9)), p[1] * (1 + 0.12 * math.cos(p[0] * 6 + s * 5)), p[2] * 0.8))
        canopy.add(blob.t(*c))
    m.part("tree_shadow", merge(trunk, branches), "bark", mass=800, extra=[(canopy, "foliage")])
