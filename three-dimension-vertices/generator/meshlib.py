"""Pure-Python procedural mesh library (no numpy).

Conventions: metres, Z up, X forward (SDF/Gazebo). Every primitive is a
closed, outward-facing triangle mesh so mass properties can be integrated.
"""
import math

TAU = math.tau


def _rot(rx, ry, rz):
    """Rotation matrix for SDF rpy (degrees): R = Rz * Ry * Rx."""
    a, b, c = (math.radians(x) for x in (rx, ry, rz))
    ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    return (
        (cc * cb, cc * sb * sa - sc * ca, cc * sb * ca + sc * sa),
        (sc * cb, sc * sb * sa + cc * ca, sc * sb * ca - cc * sa),
        (-sb, cb * sa, cb * ca),
    )


class Mesh:
    __slots__ = ("v", "f")

    def __init__(self, v=None, f=None):
        self.v = v if v is not None else []
        self.f = f if f is not None else []

    # ---- composition -------------------------------------------------
    def add(self, *meshes):
        for m in meshes:
            off = len(self.v)
            self.v.extend(m.v)
            self.f.extend((a + off, b + off, c + off) for a, b, c in m.f)
        return self

    def copy(self):
        return Mesh(list(self.v), list(self.f))

    # ---- transforms (in place, chainable) -----------------------------
    def t(self, x=0.0, y=0.0, z=0.0):
        self.v = [(p[0] + x, p[1] + y, p[2] + z) for p in self.v]
        return self

    def s(self, x, y=None, z=None):
        y = x if y is None else y
        z = x if z is None else z
        self.v = [(p[0] * x, p[1] * y, p[2] * z) for p in self.v]
        if x * y * z < 0:
            self.f = [(a, c, b) for a, b, c in self.f]
        return self

    def r(self, rx=0.0, ry=0.0, rz=0.0):
        m = _rot(rx, ry, rz)
        self.v = [
            (
                m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2],
                m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2],
                m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2],
            )
            for p in self.v
        ]
        return self

    def map(self, fn):
        self.v = [fn(p) for p in self.v]
        return self

    def bbox(self):
        xs, ys, zs = zip(*self.v)
        return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))

    # ---- cleanup -----------------------------------------------------
    def weld(self, eps=1e-7):
        key = {}
        remap = []
        nv = []
        inv = 1.0 / eps
        for p in self.v:
            k = (round(p[0] * inv), round(p[1] * inv), round(p[2] * inv))
            i = key.get(k)
            if i is None:
                i = len(nv)
                key[k] = i
                nv.append(p)
            remap.append(i)
        nf = []
        for a, b, c in self.f:
            a, b, c = remap[a], remap[b], remap[c]
            if a != b and b != c and a != c:
                nf.append((a, b, c))
        self.v, self.f = nv, nf
        return self


def merge(*meshes):
    return Mesh().add(*meshes)


# ======================================================================
# Primitives
# ======================================================================

def lathe(profile, seg=64, rmod=None, closed=False):
    """Revolve (r, z) profile around Z.

    Solid convention: start on the axis at the bottom, walk outward and up,
    finish on the axis at the top. ``closed=True`` joins last point to first
    (for rings such as tubes and tori). ``rmod(theta, r, z) -> r`` lets you
    sculpt the surface (tread, knurl, flutes, fins).
    """
    v, f, rings = [], [], []
    for (r, z) in profile:
        if r <= 1e-12:
            idx = len(v)
            v.append((0.0, 0.0, z))
            rings.append([idx] * seg)
            continue
        ring = []
        for j in range(seg):
            th = TAU * j / seg
            rr = rmod(th, r, z) if rmod else r
            ring.append(len(v))
            v.append((rr * math.cos(th), rr * math.sin(th), z))
        rings.append(ring)
    n = len(rings)
    pairs = [(i, i + 1) for i in range(n - 1)]
    if closed:
        pairs.append((n - 1, 0))
    for i0, i1 in pairs:
        r0, r1 = rings[i0], rings[i1]
        for j in range(seg):
            j1 = (j + 1) % seg
            a, b, c, d = r0[j], r0[j1], r1[j1], r1[j]
            if a != b and b != c and a != c:
                f.append((a, b, c))
            if a != c and c != d and a != d:
                f.append((a, c, d))
    return Mesh(v, f)


def _arc(cx, cz, r, a0, a1, n):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * k / n)),
             cz + r * math.sin(math.radians(a0 + (a1 - a0) * k / n))) for k in range(n + 1)]


def cyl(r, h, seg=64, bevel=0.0, bseg=4, rmod=None, z0=None):
    """Solid cylinder along Z, centred (or base at z0), optional rounded edge."""
    lo = -h / 2 if z0 is None else z0
    hi = lo + h
    b = min(bevel, r * 0.49, h * 0.49)
    if b <= 0:
        prof = [(0, lo), (r, lo), (r, hi), (0, hi)]
    else:
        prof = [(0, lo)] + _arc(r - b, lo + b, b, -90, 0, bseg) + _arc(r - b, hi - b, b, 0, 90, bseg) + [(0, hi)]
    return lathe(prof, seg, rmod)


def cone(r0, r1, h, seg=64, z0=0.0):
    return lathe([(0, z0), (r0, z0), (r1, z0 + h), (0, z0 + h)], seg)


def tube(ro, ri, h, seg=64, z0=None, rmod=None):
    lo = -h / 2 if z0 is None else z0
    hi = lo + h
    return lathe([(ri, lo), (ro, lo), (ro, hi), (ri, hi)], seg, rmod, closed=True)


def sphere(r, seg=48, rings=None):
    rings = rings or seg // 2
    prof = [(r * math.sin(math.pi * k / rings), -r * math.cos(math.pi * k / rings)) for k in range(rings + 1)]
    prof[0] = (0, -r)
    prof[-1] = (0, r)
    return lathe(prof, seg)


def ellipsoid(rx, ry, rz, seg=48):
    return sphere(1.0, seg).s(rx, ry, rz)


def torus(R, r, seg=64, tseg=24):
    prof = [(R + r * math.cos(TAU * k / tseg), r * math.sin(TAU * k / tseg)) for k in range(tseg)]
    return lathe(prof, seg, closed=True)


def capsule(r, h, seg=32):
    """Capsule along Z, total length h."""
    c = max(h / 2 - r, 0)
    prof = [(0, -c - r)] + _arc(0, -c, r, -90, 0, seg // 4)[1:] + _arc(0, c, r, 0, 90, seg // 4)[:-1] + [(0, c + r)]
    return lathe(prof, seg)


def _axis_stops(h, r, m):
    """Coordinates along one axis of a rounded box, dense in the rounded zone."""
    if r <= 0:
        return [-h, h]
    pts = [-h + r - r * math.cos(math.pi / 2 * k / m) for k in range(m, -1, -1)]
    pts = [-h + r * (1 - math.sin(math.pi / 2 * k / m)) for k in range(m + 1)]
    pts = sorted(set([round(p, 12) for p in pts] + [round(-p, 12) for p in pts]))
    return pts


def rbox(sx, sy, sz, rad=0.005, m=5):
    """Box (centred) with rounded edges/corners of radius ``rad``."""
    hx, hy, hz = sx / 2, sy / 2, sz / 2
    rad = max(0.0, min(rad, hx * 0.99, hy * 0.99, hz * 0.99))
    ax = [_axis_stops(hx, rad, m), _axis_stops(hy, rad, m), _axis_stops(hz, rad, m)]
    h = (hx, hy, hz)
    v, f = [], []
    for axis in range(3):
        u, w = (axis + 1) % 3, (axis + 2) % 3
        for sign in (-1, 1):
            base = len(v)
            us, ws = ax[u], ax[w]
            for a in us:
                for b in ws:
                    p = [0.0, 0.0, 0.0]
                    p[axis] = sign * h[axis]
                    p[u] = a
                    p[w] = b
                    v.append(tuple(p))
            nw = len(ws)
            for i in range(len(us) - 1):
                for j in range(nw - 1):
                    a0 = base + i * nw + j
                    a1 = a0 + nw
                    q = (a0, a1, a1 + 1, a0 + 1)
                    if sign < 0:
                        q = q[::-1]
                    f.append((q[0], q[1], q[2]))
                    f.append((q[0], q[2], q[3]))
    if rad > 0:
        inner = (hx - rad, hy - rad, hz - rad)
        out = []
        for p in v:
            c = [max(-inner[k], min(inner[k], p[k])) for k in range(3)]
            d = [p[k] - c[k] for k in range(3)]
            n = math.sqrt(d[0] ** 2 + d[1] ** 2 + d[2] ** 2) or 1.0
            out.append(tuple(c[k] + d[k] / n * rad for k in range(3)))
        v = out
    return Mesh(v, f).weld(1e-9)


def box(sx, sy, sz):
    return rbox(sx, sy, sz, 0)


# ---- polygons / extrusion ---------------------------------------------

def _area2(poly):
    return sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1]
               for i in range(len(poly)))


def triangulate(poly):
    """Ear clipping for a simple polygon (CCW). Returns index triples."""
    idx = list(range(len(poly)))
    if _area2(poly) < 0:
        idx.reverse()
    tris = []

    def inside(p, a, b, c):
        def s(p1, p2, p3):
            return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1])
        d1, d2, d3 = s(p, a, b), s(p, b, c), s(p, c, a)
        return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))

    guard = 0
    while len(idx) > 3 and guard < 100000:
        guard += 1
        n = len(idx)
        for k in range(n):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % n]
            a, b, c = poly[i0], poly[i1], poly[i2]
            if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-14:
                continue
            if any(inside(poly[j], a, b, c) for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2))
            idx.pop(k)
            break
        else:
            break
    if len(idx) == 3:
        tris.append(tuple(idx))
    return tris


def extrude(poly, h, z0=None):
    """Extrude a 2D polygon (XY) along Z with hard edges."""
    if _area2(poly) < 0:
        poly = poly[::-1]
    lo = -h / 2 if z0 is None else z0
    hi = lo + h
    n = len(poly)
    v = [(x, y, lo) for x, y in poly] + [(x, y, hi) for x, y in poly]
    f = []
    for a, b, c in triangulate(poly):
        f.append((c, b, a))
        f.append((a + n, b + n, c + n))
    for i in range(n):
        j = (i + 1) % n
        base = len(v)
        v += [(poly[i][0], poly[i][1], lo), (poly[j][0], poly[j][1], lo),
              (poly[j][0], poly[j][1], hi), (poly[i][0], poly[i][1], hi)]
        f += [(base, base + 1, base + 2), (base, base + 2, base + 3)]
    return Mesh(v, f)


def rrect(w, h, r, seg=8):
    """Rounded rectangle polygon (CCW), centred."""
    r = min(r, w / 2 * 0.999, h / 2 * 0.999)
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90),
                       (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for k in range(seg + 1):
            a = math.radians(a0 + 90 * k / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def circle(r, seg=48, cx=0.0, cy=0.0):
    return [(cx + r * math.cos(TAU * k / seg), cy + r * math.sin(TAU * k / seg)) for k in range(seg)]


# ---- sweeps / lofts ----------------------------------------------------

def _sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def _add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def _mul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def _dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def _cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _norm(a):
    n = math.sqrt(_dot(a, a)) or 1.0
    return (a[0] / n, a[1] / n, a[2] / n)


def sweep(path, radius, seg=24, closed=False, caps=True):
    """Circular tube along a polyline (parallel-transport frames).
    ``radius`` may be a float or a list (one per path point)."""
    n = len(path)
    rad = radius if isinstance(radius, (list, tuple)) else [radius] * n
    tang = []
    for i in range(n):
        if closed:
            d = _sub(path[(i + 1) % n], path[i - 1])
        else:
            d = _sub(path[min(i + 1, n - 1)], path[max(i - 1, 0)])
        tang.append(_norm(d))
    up = (0, 0, 1) if abs(tang[0][2]) < 0.9 else (1, 0, 0)
    nrm = _norm(_cross(tang[0], up))
    v, f, rings = [], [], []
    for i in range(n):
        if i > 0:
            nrm = _norm(_sub(nrm, _mul(tang[i], _dot(nrm, tang[i]))))
        bin_ = _cross(tang[i], nrm)
        ring = []
        for j in range(seg):
            a = TAU * j / seg
            off = _add(_mul(nrm, math.cos(a) * rad[i]), _mul(bin_, math.sin(a) * rad[i]))
            ring.append(len(v))
            v.append(_add(path[i], off))
        rings.append(ring)
    pairs = [(i, i + 1) for i in range(n - 1)] + ([(n - 1, 0)] if closed else [])
    for i0, i1 in pairs:
        for j in range(seg):
            j1 = (j + 1) % seg
            a, b, c, d = rings[i0][j], rings[i0][j1], rings[i1][j1], rings[i1][j]
            f += [(a, d, c), (a, c, b)]
    if caps and not closed:
        for ring, p, flip in ((rings[0], path[0], True), (rings[-1], path[-1], False)):
            ci = len(v)
            v.append(p)
            for j in range(seg):
                a, b = ring[j], ring[(j + 1) % seg]
                f.append((ci, b, a) if flip else (ci, a, b))
    m = Mesh(v, f)
    # make sure the tube faces outward
    if signed_volume(m) < 0:
        m.f = [(a, c, b) for a, b, c in m.f]
    return m


def loft(sections, caps=True):
    """Loft closed loops. ``sections`` = list of lists of 3D points, all the
    same length, ordered along the loft direction."""
    n, m = len(sections), len(sections[0])
    v, f = [], []
    for s in sections:
        v.extend(s)
    for i in range(n - 1):
        for j in range(m):
            j1 = (j + 1) % m
            a, b, c, d = i * m + j, i * m + j1, (i + 1) * m + j1, (i + 1) * m + j
            f += [(a, b, c), (a, c, d)]
    if caps:
        for k, flip in ((0, True), (n - 1, False)):
            s = sections[k]
            cen = (sum(p[0] for p in s) / m, sum(p[1] for p in s) / m, sum(p[2] for p in s) / m)
            ci = len(v)
            v.append(cen)
            for j in range(m):
                a, b = k * m + j, k * m + (j + 1) % m
                f.append((ci, b, a) if flip else (ci, a, b))
    mesh = Mesh(v, f)
    if signed_volume(mesh) < 0:
        mesh.f = [(a, c, b) for a, b, c in mesh.f]
    return mesh


def superellipse(w, h, e=4.0, seg=64, cy=0.0, cz=0.0):
    """Superellipse loop in the YZ plane (w = full width, h = full height)."""
    pts = []
    for k in range(seg):
        a = TAU * k / seg
        c, s = math.cos(a), math.sin(a)
        y = (abs(c) ** (2 / e)) * math.copysign(1, c) * w / 2
        z = (abs(s) ** (2 / e)) * math.copysign(1, s) * h / 2
        pts.append((cy + y, cz + z))
    return pts


def bezier(pts, n=32):
    """Catmull-Rom spline through control points -> dense polyline."""
    if len(pts) < 3:
        a, b = pts
        return [tuple(a[k] + (b[k] - a[k]) * t / n for k in range(3)) for t in range(n + 1)]
    out = []
    P = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        steps = max(2, n // (len(pts) - 1))
        for s in range(steps):
            t = s / steps
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                                    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in range(3)))
    out.append(tuple(pts[-1]))
    return out


def helix(r, pitch, turns, n_per_turn=48, z0=0.0):
    n = int(turns * n_per_turn)
    return [(r * math.cos(TAU * k / n_per_turn), r * math.sin(TAU * k / n_per_turn), z0 + pitch * k / n_per_turn)
            for k in range(n + 1)]


# ---- compound helpers ---------------------------------------------------

def hexnut(af, h, hole=0.0, seg_chamfer=True):
    """Hex nut (across-flats ``af``) along Z with chamfered corners."""
    rc = af / 2 / math.cos(math.pi / 6)
    if hole > 0:
        m = tube(rc, hole / 2, h, seg=6)
    else:
        m = cyl(rc, h, seg=6)
    m.r(0, 0, 30)
    if seg_chamfer:
        lim = rc * 0.92
        def ch(p):
            r = math.hypot(p[0], p[1])
            if r > lim and abs(abs(p[2]) - h / 2) < 1e-9 and r > hole / 2 + 1e-9:
                k = lim / r
                return (p[0] * k, p[1] * k, p[2])
            return p
        m.map(ch)
    return m


def bolt(d, length, head_af=None, head_h=None, seg=32):
    head_af = head_af or d * 1.6
    head_h = head_h or d * 0.65
    shank = cyl(d / 2, length, seg, bevel=d * 0.08, z0=-length,
                rmod=lambda th, r, z: r * (1 - 0.06 * (0.5 + 0.5 * math.sin(th + z / (d * 0.15) * TAU))) if r > d * 0.4 else r)
    return merge(hexnut(head_af, head_h).t(0, 0, head_h / 2), shank)


def array_polar(mesh, n, radius=0.0, axis="z", phase=0.0):
    out = Mesh()
    for k in range(n):
        a = phase + 360.0 * k / n
        m = mesh.copy()
        if axis == "z":
            m.t(radius, 0, 0).r(0, 0, a)
        elif axis == "y":
            m.t(radius, 0, 0).r(0, a, 0)
        else:
            m.t(0, radius, 0).r(a, 0, 0)
        out.add(m)
    return out


def array_lin(mesh, n, dx=0.0, dy=0.0, dz=0.0, centre=True):
    out = Mesh()
    off = (n - 1) / 2 if centre else 0
    for k in range(n):
        out.add(mesh.copy().t(dx * (k - off), dy * (k - off), dz * (k - off)))
    return out


def grille(w, h, bar, gap, depth, axis="z"):
    """Parallel bars filling a w x h rectangle in XY plane (bars along Y)."""
    n = max(1, int(w / (bar + gap)))
    return array_lin(rbox(bar, h, depth, bar * 0.4, 2), n, dx=w / n)


def fan_blades(r_hub, r_tip, n=3, chord=0.08, thick=0.004, twist=30, seg=16):
    """Twisted propeller blades around Z."""
    out = Mesh()
    for k in range(n):
        secs = []
        for i in range(seg + 1):
            t = i / seg
            rr = r_hub + (r_tip - r_hub) * t
            c = chord * (0.7 + 0.6 * math.sin(math.pi * min(t * 1.1, 1)))
            tw = math.radians(twist * (1 - t) + 10)
            loop = []
            for a, b in superellipse(c, thick, 2.2, 16):
                # a along chord, b thickness; twist around radial axis X
                y = a * math.cos(tw) - b * math.sin(tw)
                z = a * math.sin(tw) + b * math.cos(tw)
                loop.append((rr, y, z))
            secs.append(loop)
        out.add(loft(secs).r(0, 0, 360.0 * k / n))
    return out


# ======================================================================
# Mass properties
# ======================================================================

def signed_volume(m):
    vol = 0.0
    v = m.v
    for a, b, c in m.f:
        vol += _dot(v[a], _cross(v[b], v[c]))
    return vol / 6.0


def mass_props(m):
    """Volume, centroid and inertia tensor (unit density) of a closed mesh,
    via signed tetrahedra (Tonon 2004). Inertia about the centroid."""
    V = 0.0
    cx = cy = cz = 0.0
    xx = yy = zz = xy = yz = xz = 0.0
    v = m.v
    for ia, ib, ic in m.f:
        a, b, c = v[ia], v[ib], v[ic]
        d = _dot(a, _cross(b, c)) / 6.0
        V += d
        cx += d * (a[0] + b[0] + c[0]) / 4
        cy += d * (a[1] + b[1] + c[1]) / 4
        cz += d * (a[2] + b[2] + c[2]) / 4
        for k, acc in ((0, "xx"), (1, "yy"), (2, "zz")):
            pass
        ax, ay, az = a
        bx, by, bz = b
        qx, qy, qz = c
        xx += d / 10 * (ax * ax + bx * bx + qx * qx + ax * bx + ax * qx + bx * qx)
        yy += d / 10 * (ay * ay + by * by + qy * qy + ay * by + ay * qy + by * qy)
        zz += d / 10 * (az * az + bz * bz + qz * qz + az * bz + az * qz + bz * qz)
        xy += d / 20 * (2 * ax * ay + 2 * bx * by + 2 * qx * qy + ax * by + bx * ay + ax * qy + qx * ay + bx * qy + qx * by)
        yz += d / 20 * (2 * ay * az + 2 * by * bz + 2 * qy * qz + ay * bz + by * az + ay * qz + qy * az + by * qz + qy * bz)
        xz += d / 20 * (2 * ax * az + 2 * bx * bz + 2 * qx * qz + ax * bz + bx * az + ax * qz + qx * az + bx * qz + qx * bz)
    if V <= 1e-15:
        return None
    cx, cy, cz = cx / V, cy / V, cz / V
    # second moments about centroid
    xx -= V * cx * cx
    yy -= V * cy * cy
    zz -= V * cz * cz
    xy -= V * cx * cy
    yz -= V * cy * cz
    xz -= V * cx * cz
    I = {
        "ixx": yy + zz, "iyy": xx + zz, "izz": xx + yy,
        "ixy": -xy, "iyz": -yz, "ixz": -xz,
    }
    return V, (cx, cy, cz), I


# ======================================================================
# Output
# ======================================================================

def write_obj(m, path, name, smooth_deg=35.0):
    """Write OBJ with angle-thresholded vertex normals (hard edges stay hard)."""
    v, f = m.v, m.f
    fn = []
    for a, b, c in f:
        n = _cross(_sub(v[b], v[a]), _sub(v[c], v[a]))
        fn.append(n)  # area weighted
    unit = [_norm(n) for n in fn]
    vf = [[] for _ in v]
    for i, tri in enumerate(f):
        for k in tri:
            vf[k].append(i)
    cos_t = math.cos(math.radians(smooth_deg))
    normals, nkey, corner = [], {}, []
    for i, tri in enumerate(f):
        ids = []
        for k in tri:
            acc = (0.0, 0.0, 0.0)
            for j in vf[k]:
                if _dot(unit[j], unit[i]) >= cos_t:
                    acc = _add(acc, fn[j])
            nn = _norm(acc)
            key = (round(nn[0], 4), round(nn[1], 4), round(nn[2], 4))
            idx = nkey.get(key)
            if idx is None:
                idx = len(normals)
                nkey[key] = idx
                normals.append(key)
            ids.append(idx)
        corner.append(ids)
    with open(path, "w") as fh:
        fh.write(f"# {name}: {len(v)} vertices, {len(f)} triangles. Units: metres, Z-up.\n")
        fh.write(f"o {name}\n")
        fh.write("".join(f"v {p[0]:.6f} {p[1]:.6f} {p[2]:.6f}\n" for p in v))
        fh.write("".join(f"vn {n[0]:.4f} {n[1]:.4f} {n[2]:.4f}\n" for n in normals))
        fh.write("s 1\n")
        fh.write("".join(f"f {a + 1}//{na + 1} {b + 1}//{nb + 1} {c + 1}//{nc + 1}\n"
                         for (a, b, c), (na, nb, nc) in zip(f, corner)))
