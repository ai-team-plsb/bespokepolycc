"""Reusable detailed sub-assemblies shared by several models."""
import math

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude

TAU = math.tau


# ---------------------------------------------------------------- wheels
def tyre(R, width, rim_r, worn=0.0, seg=144):
    """Tyre around the Y axis, centred at origin. ``worn`` 0..1 flattens tread."""
    hw = width / 2
    sw = R - rim_r
    prof = [
        (rim_r, -hw * 0.82), (rim_r + sw * 0.15, -hw * 0.98), (rim_r + sw * 0.45, -hw * 1.02),
        (rim_r + sw * 0.75, -hw * 0.98), (R - sw * 0.08, -hw * 0.90), (R, -hw * 0.72),
        (R, -hw * 0.35), (R, 0), (R, hw * 0.35), (R, hw * 0.72), (R - sw * 0.08, hw * 0.90),
        (rim_r + sw * 0.75, hw * 0.98), (rim_r + sw * 0.45, hw * 1.02), (rim_r + sw * 0.15, hw * 0.98),
        (rim_r, hw * 0.82),
    ]
    depth = 0.009 * (1 - worn)
    n_blocks = 72

    def tread(th, r, z):
        if r < R - 1e-6 or depth <= 0:
            return r
        groove = 0.0
        # circumferential grooves
        for zc in (-hw * 0.36, hw * 0.36, 0.0):
            if abs(z - zc) < hw * 0.06:
                groove = 1
        # lateral sipes (chevron)
        ph = (th * n_blocks / TAU + abs(z) / width * 3) % 1.0
        if ph < 0.18 and abs(z) > hw * 0.1:
            groove = max(groove, 0.7)
        return r - depth * groove

    # extra rings on tread for groove resolution
    tread_z = [-hw * 0.72 + k * hw * 1.44 / 24 for k in range(25)]
    prof = prof[:5] + [(R, z) for z in tread_z] + prof[-5:]
    m = lathe(prof, seg, tread, closed=True)
    return m.r(90, 0, 0)  # axis Z -> Y


def rim(rim_r, width, spokes=5, hub_r=0.075, seg=96, lug_pcd=0.0575, lugs=5):
    """Alloy rim around Y axis, outboard face toward +Y."""
    hw = width / 2
    barrel = lathe([(rim_r * 0.92, -hw), (rim_r * 1.04, -hw), (rim_r * 1.04, -hw * 0.9), (rim_r, -hw * 0.82),
                    (rim_r * 0.90, -hw * 0.6), (rim_r * 0.88, hw * 0.3), (rim_r, hw * 0.82),
                    (rim_r * 1.04, hw * 0.9), (rim_r * 1.04, hw), (rim_r * 0.92, hw)], seg, closed=True)
    hub = lathe([(0, hw * 0.15), (hub_r, hw * 0.15), (hub_r, hw * 0.55), (hub_r * 0.8, hw * 0.75), (0, hw * 0.75)], 64)
    # lug seats
    for k in range(lugs):
        a = TAU * k / lugs
        hub.add(tube(0.012, 0.0075, 0.012, 24, z0=hw * 0.70).t(lug_pcd * math.cos(a), lug_pcd * math.sin(a), 0))
    spk = ml.Mesh()
    for k in range(spokes):
        a = 360.0 * k / spokes
        secs = []
        for i in range(13):
            t = i / 12
            rr = hub_r * 0.9 + (rim_r * 0.9 - hub_r * 0.9) * t
            w = 0.030 + 0.018 * t
            zf = hw * (0.62 - 0.25 * t * t)
            loop = [(rr, y, zf + z) for y, z in ml.superellipse(w, 0.022, 3, 16)]
            secs.append(loop)
        s = ml.loft(secs)
        spk.add(s.copy().r(0, 0, a - 6), s.copy().r(0, 0, a + 6))
    return merge(barrel, hub, spk).r(-90, 0, 0)


def lug_nut(d=0.019, h=0.022):
    nut = ml.hexnut(d, h * 0.7).t(0, 0, h * 0.35)
    dome = lathe([(0, h * 0.7)] + [(d * 0.5 * math.cos(math.radians(a)), h * 0.7 + h * 0.3 * math.sin(math.radians(a)))
                                   for a in range(0, 91, 10)][::-1][:-1][::-1] + [(0, h)], 32)
    dome = lathe([(0, h * 0.68), (d * 0.48, h * 0.68)] +
                 [(d * 0.48 * math.cos(math.radians(a)), h * 0.68 + h * 0.32 * math.sin(math.radians(a))) for a in range(10, 90, 10)]
                 + [(0, h)], 32)
    seat = ml.cone(d * 0.35, d * 0.5, h * 0.12, 32, z0=-h * 0.1)
    return merge(nut, dome, seat)


# ---------------------------------------------------------------- gauges
def gauge_body(r, depth, bezel_mat_mesh=True, seg=96):
    """Round gauge housing facing +Z (face at z=depth)."""
    return lathe([(0, 0), (r * 0.92, 0), (r, depth * 0.2), (r, depth * 0.85), (r * 1.04, depth * 0.9),
                  (r * 1.04, depth), (r * 0.9, depth), (r * 0.9, depth * 0.96), (0, depth * 0.96)], seg)


def gauge_ticks(r, z, n=41, sweep_deg=270, start_deg=225):
    m = ml.Mesh()
    for k in range(n):
        a = start_deg - sweep_deg * k / (n - 1)
        major = k % 5 == 0
        L = r * (0.16 if major else 0.08)
        t = rbox(L, r * (0.035 if major else 0.018), 0.0008, 0)
        t.t(r * 0.82 - L / 2, 0, z).r(0, 0, a)
        m.add(t)
    return m


def needle(length, z, width=0.004, tail=0.25):
    poly = [(-length * tail, -width * 0.8), (length * 0.0, -width), (length, -width * 0.15),
            (length, width * 0.15), (0.0, width), (-length * tail, width * 0.8)]
    return merge(extrude(poly, 0.0012, z0=z), cyl(width * 1.6, 0.003, 24, z0=z - 0.0005))


def knob(r, h, ridges=24, seg=96):
    def k(th, rr, z):
        return rr * (1 - 0.05 * max(0, math.cos(th * ridges)) ** 4) if rr > r * 0.6 else rr
    return lathe([(0, 0), (r, 0), (r, h * 0.85), (r * 0.88, h), (0, h)], seg, k)


def screw_head(d, h=None, slot="cross", seg=32):
    """Pan-head screw along +Z with a recessed drive."""
    h = h or d * 0.35
    head = lathe([(0, 0), (d / 2, 0)] + [(d / 2 * math.cos(math.radians(a)), h * math.sin(math.radians(a))) for a in range(10, 90, 10)]
                 + [(0, h)], seg)
    if slot:
        # emboss drive slot by pushing vertices down
        w = d * 0.12

        def press(p):
            x, y, z = p
            inslot = abs(y) < w and abs(x) < d * 0.4 or (slot == "cross" and abs(x) < w and abs(y) < d * 0.4)
            if inslot and z > h * 0.4:
                return (x, y, z - h * 0.45)
            return p
        head.map(press)
    return head


def push_button(r, h, seg=48):
    return lathe([(0, 0), (r, 0), (r, h * 0.8), (r * 0.9, h), (0, h * 0.97)], seg)


def rocker(w, h, depth, tilt=8.0):
    m = rbox(w, h, depth, min(w, h) * 0.12, 5)
    # dished top: lower one half
    def dish(p):
        x, y, z = p
        if z > 0:
            z = z - abs(y) / (h / 2) * depth * 0.0 + (y / (h / 2)) * depth * 0.25
        return (x, y, z)
    return m.map(dish).t(0, 0, depth / 2)


def terminal_screw(d=0.006, block=(0.012, 0.012, 0.01)):
    """Brass terminal block with screw on top (+Z)."""
    b = rbox(*block, 0.001, 2).t(0, 0, block[2] / 2)
    return merge(b, screw_head(d, slot="slot").t(0, 0, block[2]))


def cable(path, r, seg=20):
    return sweep(ml.bezier(path, max(24, len(path) * 12)), r, seg)


def coil_hose(r_coil, r_hose, pitch, turns, z0=0.0):
    return sweep(ml.helix(r_coil, pitch, turns, 48, z0), r_hose, 16)


def lettering_plate(w, h, t=0.001):
    return rbox(w, h, t, min(w, h) * 0.1, 2)


def mcb(width=0.018, h=0.085, d=0.065):
    """Single-pole DIN-rail MCB, front facing +Y, centred at origin base y=0."""
    body = rbox(width, d, h, 0.002, 3).t(0, d / 2, 0)
    nose = rbox(width * 0.98, 0.012, h * 0.5, 0.0015, 3).t(0, d + 0.006, 0)
    tog = rbox(width * 0.55, 0.014, 0.012, 0.002, 3).r(-20, 0, 0).t(0, d + 0.016, 0.004)
    screws = merge(screw_head(0.006).r(-90, 0, 0).t(0, d - 0.005, h * 0.42),
                   screw_head(0.006).r(-90, 0, 0).t(0, d - 0.005, -h * 0.42))
    return merge(body, nose, tog, screws)


def fins(w, h, depth, n, t=0.0006, axis="x"):
    """n thin plates (heat-exchanger fins)."""
    out = ml.Mesh()
    for k in range(n):
        x = -w / 2 + w * (k + 0.5) / n
        out.add(box(t, depth, h).t(x, 0, 0))
    return out


def box(*a):
    return ml.box(*a)
