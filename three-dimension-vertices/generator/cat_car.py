"""Sedan (#8) built from parametric surfaces.

The outer skin is one cross-section profile swept along three curves
(roof/deck line TOP, sill line BOT and plan width WID). Everything that sits
on the skin (doors, hood, lights, seams, trim) is a thin shell sampled from the
same surface, so all the panels line up and stay flush.

Frame: X forward, Y left, Z up, origin on the ground under the car centre.
Malaysian right-hand drive (driver on -Y).
"""
import math

import meshlib as ml
from meshlib import merge, cyl, tube, rbox, lathe, torus, sphere, sweep, extrude, loft, box
from common import cable
from registry import model
from cat_vehicle import WR, AXLE_F, AXLE_R, TRACK, engine_core, wheel_meshes

TAU = math.tau
XR, XF = -2.30, 2.30
FIREWALL = 0.98
BAY_FRONT = 2.02
ARCH_R = 0.372
XG0, XG1 = -1.40, 0.98        # greenhouse (cabin glass) from C-pillar base to cowl


# ------------------------------------------------------------------ curves
def pchip(xs, ys):
    """Monotone cubic interpolation (no overshoot between stations)."""
    n = len(xs)
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] <= 0:
            m[i] = 0.0
        else:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0]
        if x >= xs[-1]:
            return ys[-1]
        i = max(k for k in range(n - 1) if xs[k] <= x)
        t = (x - xs[i]) / h[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])
    return f


TOP = pchip([-2.30, -2.27, -2.18, -1.95, -1.40, 0.00, FIREWALL, 1.60, 2.05, 2.20, 2.30],
            [0.880, 0.955, 0.995, 1.015, 1.025, 1.005, 0.985, 0.905, 0.805, 0.755, 0.680])
BOT = pchip([-2.30, -2.18, -1.90, 1.85, 2.12, 2.30],
            [0.380, 0.290, 0.215, 0.215, 0.255, 0.310])
WID = pchip([-2.30, -2.23, -2.08, -1.60, 1.45, 1.95, 2.18, 2.30],
            [1.560, 1.680, 1.755, 1.790, 1.790, 1.755, 1.660, 1.540])
ROOF = pchip([XG0, -1.12, -0.80, -0.50, 0.00, 0.30, 0.62, XG1],
             [TOP(XG0) - 0.015, 1.200, 1.375, 1.435, 1.450, 1.425, 1.255, TOP(XG1) - 0.015])

# Body half cross-section (y / half-width, z fraction between BOT and TOP),
# from bottom centre around the side to top centre. Index -> u = i / 14.
CP = [(0.00, 0.000), (0.50, 0.000), (0.82, 0.008), (0.93, 0.045), (0.975, 0.14), (0.995, 0.29),
      (1.000, 0.45), (1.000, 0.58), (0.992, 0.70), (0.970, 0.81), (0.930, 0.90), (0.860, 0.965),
      (0.750, 0.995), (0.500, 1.010), (0.000, 1.015)]
NCP = len(CP) - 1
# Greenhouse half cross-section from the belt edge to the roof centre. v = i / 8.
GP = [(0.845, -0.08), (0.840, 0.00), (0.815, 0.30), (0.785, 0.60), (0.745, 0.80), (0.685, 0.92),
      (0.575, 0.98), (0.385, 1.00), (0.000, 1.005)]
NGP = len(GP) - 1


def _cr(pts, t):
    n = len(pts)
    i = min(max(int(t), 0), n - 2)
    s = t - i
    p0, p1, p2, p3 = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, n - 1)]
    return tuple(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * s + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * s * s
                        + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * s ** 3) for k in range(2))


def _in_arch(p, r=ARCH_R):
    x, y, z = p
    if abs(y) < 0.62:
        return None
    for xa in (AXLE_F, AXLE_R):
        if math.hypot(x - xa, z - WR) < r:
            return xa
    return None


def arch(p):
    """Snap a skin point that lies inside a wheel opening onto the arch edge."""
    xa = _in_arch(p)
    if xa is None:
        return p
    x, y, z = p
    dx, dz = x - xa, z - WR
    k = ARCH_R / max(math.hypot(dx, dz), 1e-6)
    return (xa + dx * k, y, WR + dz * k)


def _snap(p, xa):
    x, y, z = p
    dx, dz = x - xa, z - WR
    if dz > 0.5 * ARCH_R:                      # top of the arch: radial
        k = ARCH_R / max(math.hypot(dx, dz), 1e-6)
        return (xa + dx * k, y, WR + dz * k)
    dz = max(dz, -0.99 * ARCH_R)               # sides: slide along x, keep height
    return (xa + math.copysign(math.sqrt(ARCH_R ** 2 - dz * dz), dx or 1.0), y, z)


def cut_arches(mesh):
    """Remove skin triangles inside the wheel openings and snap the vertices
    on the cut boundary onto the arch so the opening edge is a clean curve."""
    v = mesh.v
    keep, cut = [], set()
    for tri in mesh.f:
        c = tuple(sum(v[i][k] for i in tri) / 3 for k in range(3))
        if _in_arch(c) is None:
            keep.append(tri)
        else:
            cut.update(tri)
    used = {i for tri in keep for i in tri}
    nv = list(v)
    for i in cut & used:
        xa = _in_arch(v[i], ARCH_R + 0.05)
        if xa is not None:
            nv[i] = _snap(v[i], xa)
    mesh.f, mesh.v = keep, nv
    return mesh


def S(x, u, side=1, raw=True):
    """Point on the body skin. u: 0 bottom centre .. 1 top centre."""
    yf, zf = _cr(CP, u * NCP)
    zb, zt = BOT(x), TOP(x)
    return (x, side * yf * WID(x) / 2, zb + zf * (zt - zb))


def G(x, v, side=1):
    """Point on the greenhouse. v: 0 belt edge .. 1 roof centre."""
    yf, zf = _cr(GP, v * NGP)
    base = TOP(x) - 0.015
    return (x, side * yf * WID(x) / 2, base + zf * (ROOF(x) - base))


def U(i):
    return i / NCP


def V(i):
    return i / NGP


# ------------------------------------------------------------------ builders
def stations(x0, x1, base=0.035, fine=0.008, dense=()):
    xs, x = [x0], x0
    while x < x1 - 1e-9:
        step = fine if any(abs(x - d) < 0.05 for d in dense) else base
        x = min(x + step, x1)
        xs.append(x)
    return xs


ARCH_EDGES = (AXLE_F - ARCH_R, AXLE_F + ARCH_R, AXLE_R - ARCH_R, AXLE_R + ARCH_R)


def _lerp(a, b, t):
    return a + (b - a) * t


def skin_loft(xs, us, closed_mirror=True):
    """Closed loft of the full (mirrored) section for each x."""
    secs = []
    for x in xs:
        right = [S(x, u, 1) for u in us]
        left = [S(x, u, -1) for u in reversed(us[1:-1])]
        secs.append(right + left)
    return cut_arches(loft(secs))


def fender_loft(xs, side):
    """One front fender: outer skin from the sill to the hood edge, then the
    vertical inner wall of the engine bay."""
    us = [_lerp(U(2), U(12), k / 44) for k in range(45)]
    secs = []
    for x in xs:
        outer = [S(x, u, side) for u in us]
        top, bot = S(x, U(12), side, raw=True), S(x, U(2), side, raw=True)
        yin = side * 0.735 * WID(x) / 2
        inner = [(x, yin, _lerp(top[2] - 0.004, bot[2] + 0.01, k / 12)) for k in range(13)]
        loop = outer + inner
        secs.append(loop if side > 0 else loop[::-1])
    return cut_arches(loft(secs))


def patch(F, na, nb, out, inn, ref):
    """Thin closed shell over a surface patch F(a, b), a,b in [0, 1].
    Offsets are along the surface normal (outward = away from ref(p))."""
    P = [[F(i / na, j / nb) for j in range(nb + 1)] for i in range(na + 1)]
    O, I = [], []
    for i in range(na + 1):
        ro, ri = [], []
        for j in range(nb + 1):
            a = ml._sub(P[min(i + 1, na)][j], P[max(i - 1, 0)][j])
            b = ml._sub(P[i][min(j + 1, nb)], P[i][max(j - 1, 0)])
            n = ml._norm(ml._cross(a, b))
            if ml._dot(n, ml._sub(P[i][j], ref(P[i][j]))) < 0:
                n = ml._mul(n, -1)
            ro.append(ml._add(P[i][j], ml._mul(n, out)))
            ri.append(ml._add(P[i][j], ml._mul(n, inn)))
        O.append(ro)
        I.append(ri)
    v, f = [], []
    oi = lambda i, j: i * (nb + 1) + j
    off = (na + 1) * (nb + 1)
    ii = lambda i, j: off + oi(i, j)
    for row in O:
        v.extend(row)
    for row in I:
        v.extend(row)

    def quad(a, b, c, d):
        f.append((a, b, c))
        f.append((a, c, d))
    for i in range(na):
        for j in range(nb):
            quad(oi(i, j), oi(i + 1, j), oi(i + 1, j + 1), oi(i, j + 1))
            quad(ii(i, j), ii(i, j + 1), ii(i + 1, j + 1), ii(i + 1, j))
    for i in range(na):
        quad(oi(i + 1, 0), oi(i, 0), ii(i, 0), ii(i + 1, 0))
        quad(oi(i, nb), oi(i + 1, nb), ii(i + 1, nb), ii(i, nb))
    for j in range(nb):
        quad(oi(na, j + 1), oi(na, j), ii(na, j), ii(na, j + 1))
        quad(oi(0, j), oi(0, j + 1), ii(0, j + 1), ii(0, j))
    m = ml.Mesh(v, f)
    if ml.signed_volume(m) < 0:
        m.f = [(a, c, b) for a, b, c in m.f]
    return m


REF_BODY = lambda p: (p[0], 0.0, 0.62)
REF_GH = lambda p: (p[0], 0.0, 1.0)


def skin_patch(x0, x1, u0, u1, side, out=0.003, inn=-0.003, na=None, nb=None, ufun=None):
    """Patch on the body skin. u0/u1 may be callables of a (0..1 along x)."""
    na = na or max(4, int(abs(x1 - x0) / 0.02))
    nb = nb or max(3, int(abs(u1 - u0) * 60) if not callable(u0) and not callable(u1) else 12)

    def F(a, b):
        lo = u0(a) if callable(u0) else u0
        hi = u1(a) if callable(u1) else u1
        return S(_lerp(x0, x1, a), _lerp(lo, hi, b), side)
    return patch(F, na, nb, out, inn, REF_BODY)


def gh_patch(x0, x1, v0, v1, side, out=0.003, inn=-0.003, na=None, nb=None):
    na = na or max(4, int(abs(x1 - x0) / 0.02))
    nb = nb or max(3, int(abs(v1 - v0) * 40))
    return patch(lambda a, b: G(_lerp(x0, x1, a), _lerp(v0, v1, b), side), na, nb, out, inn, REF_GH)


def seam_x(x, u0, u1, side, w=0.005):
    return skin_patch(x - w / 2, x + w / 2, u0, u1, side, 0.0015, -0.002, na=1, nb=40)


def seam_u(x0, x1, u, side, w=0.004):
    du = w / 0.9
    return skin_patch(x0, x1, u - du / 2, u + du / 2, side, 0.0015, -0.002, nb=1)


def face_plate(poly_yz, depth, x0):
    """Extrude a polygon given in (y, z) along +X starting at x0."""
    return extrude([(-z, y) for y, z in poly_yz], depth, z0=0).r(0, 90, 0).t(x0, 0, 0)


def rr_yz(w, h, r, yc, zc, seg=8):
    return [(yc + y, zc + z) for y, z in ml.rrect(w, h, r, seg)]


def half_ring_y(xc, zc, r0, r1, y0, y1, a0=-12, a1=192, n=48):
    """Wheel-well liner: arc-shaped shell around the Y axis."""
    def loop(y):
        outer = [(xc + r1 * math.cos(math.radians(_lerp(a0, a1, k / n))), y, zc + r1 * math.sin(math.radians(_lerp(a0, a1, k / n)))) for k in range(n + 1)]
        inner = [(xc + r0 * math.cos(math.radians(_lerp(a1, a0, k / n))), y, zc + r0 * math.sin(math.radians(_lerp(a1, a0, k / n)))) for k in range(n + 1)]
        return outer + inner
    return loft([loop(y0), loop(y1)])


# ------------------------------------------------------------------ assemblies
def body_shell():
    us = [k / 72 for k in range(73)]
    rear = skin_loft(stations(XR, FIREWALL, dense=ARCH_EDGES + (XR,)), us)
    nose = skin_loft(stations(BAY_FRONT - 0.03, XF, base=0.02, dense=(XF,)), us)
    fx = stations(FIREWALL - 0.005, BAY_FRONT, dense=ARCH_EDGES)
    fenders = merge(fender_loft(fx, 1), fender_loft(fx, -1))
    gh_x = stations(XG0, XG1, base=0.025, dense=(XG0, XG1))
    vs = [k / 40 for k in range(41)]
    secs = []
    for x in gh_x:
        right = [G(x, v, 1) for v in vs]
        left = [G(x, v, -1) for v in reversed(vs[:-1])]
        secs.append(right + left)
    glass = loft(secs)
    return merge(rear, nose, fenders), glass


def paint_overlays():
    """Roof skin and pillars on top of the glass greenhouse (body colour)."""
    p = ml.Mesh()
    for s in (1, -1):
        p.add(gh_patch(-0.76, 0.33, V(5.0), 1.0, s, 0.004, -0.004, nb=24))            # roof
        p.add(gh_patch(0.30, XG1 - 0.005, V(4.4), V(5.5), s, 0.004, -0.004))           # A pillar
        p.add(gh_patch(XG0 + 0.005, -0.93, 0.0, V(5.5), s, 0.004, -0.004, nb=24))      # C pillar
        p.add(gh_patch(-0.95, -0.74, V(4.4), V(5.5), s, 0.004, -0.004))
    return p


def black_trim():
    t = ml.Mesh()
    for s in (1, -1):
        t.add(gh_patch(-0.135, -0.025, 0.0, V(4.6), s, 0.005, -0.002, nb=20))          # B pillar
        t.add(gh_patch(-0.93, 0.30, V(4.4), V(4.75), s, 0.005, -0.002, nb=2))         # window header
        t.add(gh_patch(0.30, 0.90, V(4.25), V(4.45), s, 0.005, -0.002, nb=2))          # A-pillar edge
        t.add(skin_patch(-0.935, 0.985, U(2.4), U(4.0), s, 0.006, -0.004, nb=8))       # side skirt
        # door / panel seams
        t.add(seam_x(0.975, U(4.0), U(11.0), s))
        t.add(seam_x(-0.075, U(4.0), U(11.0), s))
        t.add(seam_x(-0.905, U(4.0), U(11.0), s))
        t.add(seam_u(-0.905, 0.975, U(4.0), s))
        t.add(seam_u(FIREWALL + 0.02, BAY_FRONT, U(11.62), s))                          # hood side gap
        t.add(seam_u(-2.22, XG0 - 0.02, U(11.3), s))                                    # trunk side gap
        # wheel-well liners
        for xa in (AXLE_F, AXLE_R):
            t.add(half_ring_y(xa, WR, ARCH_R - 0.012, ARCH_R - 0.004, s * 0.60, s * 0.86))
        # door aperture shadow (seen when the front door is open)
        if s > 0:
            t.add(skin_patch(-0.06, 0.965, U(4.1), U(10.9), s, 0.0008, -0.001, nb=24))
    # trunk front gap and hood front gap across the top
    t.add(skin_patch(XG0 - 0.025, XG0 - 0.018, U(11.3), 1.0, 1, 0.0015, -0.002, na=1, nb=12))
    t.add(skin_patch(XG0 - 0.025, XG0 - 0.018, U(11.3), 1.0, -1, 0.0015, -0.002, na=1, nb=12))
    for s in (1, -1):
        t.add(skin_patch(BAY_FRONT, BAY_FRONT + 0.006, U(11.62), 1.0, s, 0.0015, -0.002, na=1, nb=12))
    # cowl panel between hood and windscreen
    cowl = ml.Mesh()
    for s in (1, -1):
        cowl.add(skin_patch(FIREWALL - 0.02, FIREWALL + 0.03, U(11.6), 1.0, s, 0.006, -0.004, na=3, nb=14))
    t.add(cowl)
    # wipers
    for y0 in (-0.62, -0.06):
        pts = []
        for k in range(13):
            tt = k / 12
            x = _lerp(FIREWALL - 0.03, 0.80, tt)
            y = y0 + 0.50 * tt
            yf = abs(y) / (WID(x) / 2)
            v = 1 - min(yf / 0.84, 1) * 0.85
            g = G(x, v, 1 if y >= 0 else -1)
            pts.append((x, y, g[2] + 0.012))
        t.add(sweep(pts, 0.005, 8))
    # mirror base trims and rear door handles
    for s in (1, -1):
        p = S(-0.80, U(10.3), s)
        t.add(rbox(0.16, 0.03, 0.03, 0.012, 4).t(p[0], p[1] + s * 0.012, p[2]))
    # rear bumper diffuser and front lip
    for s in (1, -1):
        t.add(skin_patch(XR + 0.002, -2.05, U(0.0), U(4.2), s, 0.008, -0.004, nb=12))
        t.add(skin_patch(2.10, XF - 0.002, U(0.0), U(4.0), s, 0.008, -0.004, nb=12))
    return t


def front_face():
    """Grille, intake, fog lamps and number plate on the nose face (x = XF)."""
    blk, chrome, lens, plate = ml.Mesh(), ml.Mesh(), ml.Mesh(), ml.Mesh()
    x = XF - 0.004
    blk.add(face_plate(rr_yz(0.70, 0.12, 0.03, 0, 0.535), 0.012, x))                       # upper grille
    for k in range(4):
        chrome.add(face_plate(rr_yz(0.66, 0.008, 0.003, 0, 0.495 + k * 0.026), 0.016, x))
    chrome.add(face_plate(rr_yz(0.72, 0.014, 0.006, 0, 0.602), 0.016, x))
    chrome.add(face_plate(rr_yz(0.72, 0.014, 0.006, 0, 0.468), 0.016, x))
    chrome.add(ml.ellipsoid(0.008, 0.06, 0.035, 32).t(XF + 0.018, 0, 0.535))                 # badge
    blk.add(face_plate(rr_yz(0.92, 0.10, 0.03, 0, 0.385), 0.012, x))                        # lower intake
    for k in range(3):
        blk.add(face_plate(rr_yz(0.88, 0.006, 0.002, 0, 0.36 + k * 0.025), 0.018, x))
    for s in (1, -1):
        blk.add(face_plate(rr_yz(0.13, 0.07, 0.025, s * 0.60, 0.385), 0.012, x))
        lens.add(cyl(0.028, 0.012, 48).r(0, 90, 0).t(x + 0.016, s * 0.60, 0.385))
        chrome.add(tube(0.034, 0.028, 0.008, 48).r(0, 90, 0).t(x + 0.016, s * 0.60, 0.385))
    plate.add(face_plate(rr_yz(0.52, 0.11, 0.008, 0, 0.385), 0.008, x + 0.012))
    chars = ml.Mesh()
    for k, ch in enumerate("WXY1234"):
        chars.add(face_plate(rr_yz(0.035, 0.065, 0.004, -0.18 + k * 0.06, 0.385), 0.003, x + 0.019))
    return blk, chrome, lens, plate, chars


def rear_face():
    blk, chrome, lens, plate, chars = ml.Mesh(), ml.Mesh(), ml.Mesh(), ml.Mesh(), ml.Mesh()
    x = XR + 0.004
    plate.add(face_plate(rr_yz(0.52, 0.11, 0.008, 0, 0.625), -0.008, x - 0.004))
    for k in range(7):
        chars.add(face_plate(rr_yz(0.035, 0.065, 0.004, -0.18 + k * 0.06, 0.625), -0.003, x - 0.012))
    blk.add(face_plate(rr_yz(0.60, 0.14, 0.02, 0, 0.625), -0.004, x))                       # plate recess
    chrome.add(face_plate(rr_yz(1.10, 0.022, 0.008, 0, 0.865), -0.012, x))                  # boot garnish
    chrome.add(ml.ellipsoid(0.008, 0.055, 0.03, 32).t(XR - 0.010, 0, 0.78))                 # badge
    for s in (1, -1):
        lens.add(face_plate(rr_yz(0.10, 0.025, 0.01, s * 0.62, 0.47), -0.008, x))            # reflectors
    return blk, chrome, lens, plate, chars


def lamps_head():
    lens, housing, drl, inner = ml.Mesh(), ml.Mesh(), ml.Mesh(), ml.Mesh()
    lo = lambda a: _lerp(U(10.3), U(8.5), a)
    hi = lambda a: U(11.8)
    for s in (1, -1):
        lens.add(skin_patch(1.96, XF - 0.003, lo, hi, s, 0.010, 0.0015, na=28, nb=16))
        housing.add(skin_patch(1.96, XF - 0.003, lo, hi, s, 0.0014, -0.002, na=28, nb=16))
        drl.add(skin_patch(1.99, XF - 0.01, lo, lambda a: lo(a) + U(0.28), s, 0.0035, 0.0015, na=24, nb=3))
        inner.add(skin_patch(2.10, XF - 0.02, lambda a: lo(a) + U(0.55), lambda a: lo(a) + U(1.15), s, 0.004, 0.0015, na=16, nb=6))
        # projector lens
        p = S(2.20, U(10.6), s)
        inner.add(sphere(0.026, 32).s(1, 1, 0.8).t(p[0] - 0.01, p[1] - s * 0.008, p[2] - 0.004))
    return lens, housing, drl, inner


def lamps_tail():
    lens, inner, rev, housing = ml.Mesh(), ml.Mesh(), ml.Mesh(), ml.Mesh()
    lo = lambda a: _lerp(U(9.0), U(10.1), a)
    hi = lambda a: U(11.5)
    for s in (1, -1):
        lens.add(skin_patch(XR + 0.003, -1.98, lo, hi, s, 0.009, 0.0015, na=26, nb=14))
        housing.add(skin_patch(XR + 0.003, -1.98, lo, hi, s, 0.0014, -0.002, na=26, nb=14))
        inner.add(skin_patch(XR + 0.01, -2.02, lambda a: lo(a) + U(0.9), lambda a: lo(a) + U(1.35), s, 0.004, 0.0015, na=20, nb=4))
        inner.add(skin_patch(XR + 0.01, -2.02, lambda a: lo(a) + U(1.8), lambda a: lo(a) + U(2.0), s, 0.004, 0.0015, na=20, nb=2))
        rev.add(skin_patch(XR + 0.003, -2.24, lo, lambda a: lo(a) + U(0.8), s, 0.0105, 0.009, na=4, nb=6))
    return lens, inner, rev, housing


def interior():
    fab = ml.Mesh()
    for y in (0.38, -0.38):
        fab.add(rbox(0.50, 0.50, 0.10, 0.04, 4).t(-0.25, y, 0.48))
        fab.add(rbox(0.12, 0.50, 0.62, 0.05, 4).r(0, -14, 0).t(-0.55, y, 0.82))
        fab.add(rbox(0.10, 0.26, 0.17, 0.05, 5).r(0, -10, 0).t(-0.66, y, 1.23))
    fab.add(rbox(0.50, 1.36, 0.10, 0.04, 4).t(-0.95, 0, 0.47))
    fab.add(rbox(0.12, 1.36, 0.52, 0.05, 4).r(0, -20, 0).t(-1.15, 0, 0.76))
    for y in (-0.45, 0.0, 0.45):
        fab.add(rbox(0.09, 0.24, 0.12, 0.04, 4).r(0, -18, 0).t(-1.17, y, 1.06))
    dash = merge(rbox(0.40, 1.50, 0.16, 0.05, 4).t(0.70, 0, 0.92),
                 rbox(0.12, 0.34, 0.06, 0.02, 3).t(0.52, -0.38, 1.00))                      # cluster hood (RHD)
    col = (0.40, -0.38, 0.93)
    wheel = merge(torus(0.185, 0.016, 64, 14), *[rbox(0.15, 0.03, 0.014, 0.006, 2).t(0.08, 0, 0).r(0, 0, a) for a in (0, 180, 270)],
                  cyl(0.05, 0.05, 32)).r(0, -62, 0).t(*col)
    wheel.add(cyl(0.025, 0.30, 24).r(0, 28, 0).t(col[0] + 0.12, col[1], col[2] - 0.06))
    mirror = merge(rbox(0.03, 0.24, 0.07, 0.02, 4).t(0.52, 0, 1.30), cyl(0.008, 0.08, 12).t(0.55, 0, 1.36))
    return fab, merge(dash, wheel, mirror)


def underbody():
    u = ml.Mesh()
    u.add(rbox(1.6, 0.30, 0.10, 0.03, 3).t(-0.30, 0, 0.22))                                  # tunnel
    u.add(rbox(0.12, 1.20, 0.08, 0.02, 2).t(1.10, 0, 0.27))                                  # front subframe
    u.add(rbox(0.12, 1.20, 0.08, 0.02, 2).t(1.70, 0, 0.27))
    u.add(rbox(0.10, 1.25, 0.10, 0.02, 2).t(AXLE_R, 0, 0.30))                                # rear beam
    u.add(cyl(0.012, 1.40, 16).r(90, 0, 0).t(AXLE_F + 0.02, 0, WR + 0.0))                    # drive shafts
    for s in (1, -1):
        u.add(cyl(0.05, 0.25, 24).t(AXLE_F, s * 0.55, 0.55))                                  # strut towers
        u.add(cyl(0.035, 0.22, 24).t(AXLE_R, s * 0.55, 0.45))
    return u


def engine_bay(x0, z0):
    b = ml.Mesh()
    b.add(rbox(0.06, 1.10, 0.42, 0.01, 2).t(BAY_FRONT - 0.04, 0, 0.52))                       # radiator
    for k in range(40):
        b.add(box(0.064, 0.003, 0.38).t(BAY_FRONT - 0.04, -0.52 + k * 0.026, 0.52))
    b.add(rbox(0.30, 0.20, 0.16, 0.03, 4).t(1.62, -0.42, z0 + 0.30))                          # air box
    b.add(cable([(1.62, -0.32, z0 + 0.32), (1.50, -0.20, z0 + 0.36), (x0 - 0.05, -0.18, z0 + 0.38)], 0.035))
    b.add(rbox(0.12, 0.16, 0.10, 0.02, 3).t(FIREWALL + 0.12, -0.45, z0 + 0.38))               # brake booster
    b.add(cyl(0.11, 0.12, 48).r(0, 90, 0).t(FIREWALL + 0.07, -0.45, z0 + 0.36))
    for s in (1, -1):
        b.add(cyl(0.07, 0.03, 32).t(AXLE_F, s * 0.55, 0.80))                                  # strut tops
    return b


def reservoirs(z0):
    r = ml.Mesh()
    r.add(rbox(0.12, 0.10, 0.14, 0.02, 3).t(1.85, 0.48, z0 + 0.32))                          # coolant
    r.add(cyl(0.025, 0.02, 24).t(1.85, 0.48, z0 + 0.40))
    r.add(rbox(0.10, 0.12, 0.12, 0.02, 3).t(1.85, -0.20, z0 + 0.32))                          # washer
    return r


# ------------------------------------------------------------------ model
@model(8, "car_sedan", "Kereta sedan (pandu kanan) dengan hood dan pintu boleh dibuka, roda boleh berputar, ruang enjin terbuka, titik servis minyak dan titik angkat.")
def car_sedan(m):
    body, glass = body_shell()
    body.add(paint_overlays())
    trim = black_trim()
    fblk, fchrome, flens, fplate, fchars = front_face()
    rblk, rchrome, rlens, rplate, rchars = rear_face()
    fab, dash = interior()
    x0, z0 = 1.50, 0.36
    bay = engine_bay(x0, z0)
    discs = ml.Mesh()
    for cx, cy in ((AXLE_F, -TRACK), (AXLE_R, TRACK), (AXLE_R, -TRACK)):
        discs.add(tube(0.14, 0.03, 0.022, 64).r(90, 0, 0).t(cx, cy - math.copysign(0.07, cy), WR))
    m.part("body", body, "paint_red", mass=950,
           extra=[(glass, "glass_tint"), (merge(trim, fblk, rblk, underbody(), bay), "plastic_blk"),
                  (merge(fchrome, rchrome), "chrome"), (flens, "lens_clear"), (rlens, "lens_red"),
                  (merge(fplate, rplate), "plastic_blk"), (merge(fchars, rchars), "plastic_wht"),
                  (fab, "fabric"), (dash, "plastic_gry"), (discs, "cast_iron"), (reservoirs(z0), "plastic_wht")])

    # hood: shell over the top of the front skin, hinged at the cowl
    def hood_pt(a, b):
        x = _lerp(FIREWALL + 0.035, BAY_FRONT - 0.002, a)
        s = _lerp(-1, 1, b)
        u = 1 - abs(s) * (1 - U(11.85))
        return S(x, u, 1 if s >= 0 else -1, raw=True)
    hood = patch(hood_pt, 52, 56, 0.004, -0.012, lambda p: (p[0], 0.0, 0.3))
    hood_inner = patch(hood_pt, 26, 28, -0.012, -0.020, lambda p: (p[0], 0.0, 0.3))
    hinge = (FIREWALL + 0.035, 0.0, TOP(FIREWALL + 0.035) + 0.01)
    m.part("hood", hood, "paint_red", pivot=hinge, joint=("revolute", (0, 1, 0), -70, 0), mass=18,
           extra=[(hood_inner, "plastic_blk")])

    # front-left door (+Y), hinged at its front edge
    xd0, xd1 = -0.069, 0.969
    door = skin_patch(xd0, xd1, U(4.08), U(10.92), 1, 0.0035, -0.03, na=60, nb=40)
    card = skin_patch(xd0 + 0.02, xd1 - 0.02, U(4.4), U(10.7), 1, -0.03, -0.045, na=30, nb=20)
    dglass = gh_patch(-0.02, 0.92, V(0.25), V(4.35), 1, 0.006, 0.0035, na=40, nb=20)
    dtrim = merge(gh_patch(-0.025, 0.93, 0.0, V(0.25), 1, 0.0065, 0.0, nb=3),
                  gh_patch(-0.025, 0.30, V(4.35), V(4.6), 1, 0.0065, 0.0, nb=3))
    hp = S(0.10, U(10.3), 1)
    handle = rbox(0.16, 0.03, 0.03, 0.012, 4).t(hp[0], hp[1] + 0.012, hp[2])
    mp = S(0.80, U(11.0), 1)
    mirror = merge(ml.ellipsoid(0.10, 0.065, 0.06, 40).t(mp[0] - 0.04, mp[1] + 0.13, mp[2] + 0.10),
                   rbox(0.08, 0.10, 0.03, 0.01, 3).t(mp[0], mp[1] + 0.05, mp[2] + 0.06))
    mglass = rbox(0.004, 0.10, 0.08, 0.02, 3).t(mp[0] - 0.135, mp[1] + 0.13, mp[2] + 0.10)
    m.part("door_fl", door, "paint_red", pivot=(xd1 - 0.01, 0.87, 0.62), joint=("revolute", (0, 0, 1), -70, 0), mass=22,
           extra=[(merge(mirror), "paint_red"), (merge(handle, dtrim), "plastic_blk"), (dglass, "glass_tint"),
                  (card, "plastic_gry"), (mglass, "chrome")])

    for tag, cx, cy, side in (("fl", AXLE_F, TRACK, 1), ("fr", AXLE_F, -TRACK, -1),
                              ("rl", AXLE_R, TRACK, 1), ("rr", AXLE_R, -TRACK, -1)):
        t, r = wheel_meshes(cx, cy, side)
        m.part(f"wheel_{tag}", t, "rubber", pivot=(cx, cy, WR), joint=("continuous", (0, 1, 0)), mass=17,
               extra=[(r, "alu")])
    cx, cy = AXLE_F, TRACK
    hub = merge(cyl(0.065, 0.03, 64).r(90, 0, 0).t(cx, cy - 0.10, WR),
                tube(0.14, 0.03, 0.022, 96).r(90, 0, 0).t(cx, cy - 0.07, WR))
    for k in range(5):
        a = TAU * k / 5
        hub.add(cyl(0.006, 0.05, 16).r(90, 0, 0).t(cx + 0.0575 * math.cos(a), cy - 0.075, WR + 0.0575 * math.sin(a)))
    caliper = rbox(0.09, 0.05, 0.12, 0.012, 3).t(cx - 0.11, cy - 0.07, WR + 0.06)
    m.part("hub_fl", hub, "cast_iron", pivot=(cx, cy - 0.08, WR), extra=[(caliper, "paint_red")], mass=9)

    eng = engine_core(x0, z0)
    m.part("engine", eng["engine"], "alu", mass=120)
    m.part("oil_cap", eng["oil_cap"], "plastic_yel", pivot=(x0 + 0.06, 0.12, z0 + 0.46))
    m.part("dipstick", eng["dipstick"], "plastic_yel", pivot=(x0 - 0.18, 0.25, z0 + 0.525),
           joint=("prismatic", (0, 0, 1), 0, 0.45))
    m.part("sump", eng["sump"], "steel_dark", mass=4)
    m.part("drain_plug", eng["drain_plug"], "steel", pivot=(x0 + 0.08, 0.1, z0 - 0.096), joint=("continuous", (0, 0, 1)))
    m.part("oil_filter", eng["oil_filter"], "paint_blue", pivot=(x0 + 0.20, -0.12, z0 + 0.06))

    tip_p = (XR + 0.06, -0.52, 0.30)
    pipe = sweep(ml.bezier([(x0 - 0.05, -0.18, z0 + 0.05), (x0 - 0.30, -0.20, 0.19), (0.5, -0.22, 0.17), (-1.2, -0.30, 0.17),
                            (-1.75, -0.48, 0.20), (XR + 0.16, -0.52, 0.29), (tip_p[0], tip_p[1], tip_p[2])], 140), 0.024, 20)
    muffler = cyl(0.12, 0.40, 64, bevel=0.02).r(0, 90, 0).s(1, 1, 0.55).t(-1.85, -0.48, 0.22)
    tip = merge(lathe([(0.034, 0), (0.040, 0), (0.042, 0.10), (0.036, 0.10)], 64, closed=True).r(0, -90, 0).t(tip_p[0] + 0.02, tip_p[1], tip_p[2]))
    m.part("exhaust_tip", tip, "chrome", pivot=(XR - 0.04, tip_p[1], tip_p[2]),
           extra=[(merge(pipe, muffler), "steel_dark")])

    tx, ty, tz = 1.74, 0.46, z0 + 0.20
    tray = merge(rbox(0.30, 0.20, 0.02, 0.004, 2).t(tx, ty, tz),
                 *[rbox(0.30, 0.008, 0.03, 0.002, 1).t(tx, ty + s * 0.10, tz + 0.025) for s in (-1, 1)],
                 *[rbox(0.008, 0.20, 0.03, 0.002, 1).t(tx + s * 0.15, ty, tz + 0.025) for s in (-1, 1)],
                 rbox(0.04, 0.04, tz - 0.27, 0.004, 1).t(tx, ty, (tz + 0.27) / 2))
    m.part("battery_tray", tray, "plastic_blk", pivot=(tx, ty, tz))
    gp = (1.28, 0.60, 0.74)
    gb = merge(ml.bolt(0.008, 0.02, 0.013, 0.006), tube(0.012, 0.0045, 0.002, 32, z0=-0.002),
               rbox(0.04, 0.04, 0.004, 0.002, 1).t(0, 0, -0.004))
    m.part("ground_bolt", gb.t(*gp), "steel", pivot=gp)

    for tag, x, s in (("fl", 0.84, 1), ("fr", 0.84, -1), ("rl", -0.78, 1), ("rr", -0.78, -1)):
        y = s * 0.70
        zt = S(x, U(2.1), s, raw=True)[2]
        lp = merge(rbox(0.12, 0.05, 0.035, 0.004, 2).t(0, 0, -0.0175), rbox(0.08, 0.012, 0.03, 0.003, 2).t(0, 0, -0.045))
        for k in range(5):
            lp.add(rbox(0.004, 0.05, 0.004, 0, 1).t(-0.04 + k * 0.02, 0, -0.037))
        m.part(f"lift_point_{tag}", lp.t(x, y, zt + 0.004), "steel_dark", pivot=(x, y, zt - 0.031))

    lens, housing, drl, inner = lamps_head()
    m.part("light_head", lens, "lens_clear", pivot=(2.15, 0, 0.70),
           extra=[(housing, "chrome"), (drl, "led_white"), (inner, "plastic_blk")])
    tl, ti, tr, th = lamps_tail()
    m.part("light_tail", tl, "lens_red", pivot=(-2.15, 0, 0.90), extra=[(th, "plastic_blk"), (ti, "led_red"), (tr, "lens_clear")])
