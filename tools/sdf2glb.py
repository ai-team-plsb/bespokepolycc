"""Convert a generated SDF+OBJ model (Z-up, metres) to one GLB (Y-up).
One node per SDF link, one primitive per visual. Stdlib only.
Usage: python sdf2glb.py <models_dir> <model_name> <out.glb>
"""
import sys, os, json, math, struct, array
import xml.etree.ElementTree as ET


def pose(el):
    p = el.find('pose') if el is not None else None
    if p is None or not (p.text or '').strip():
        return [0.0] * 6
    v = [float(x) for x in p.text.split()]
    return (v + [0.0] * 6)[:6]


def mat(p):
    x, y, z, r, pi, yw = p
    cr, sr, cp, sp, cy, sy = math.cos(r), math.sin(r), math.cos(pi), math.sin(pi), math.cos(yw), math.sin(yw)
    R = [[cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
         [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
         [-sp, cp * sr, cp * cr]]
    return R, [x, y, z]


def compose(a, b):
    Ra, ta = a
    Rb, tb = b
    R = [[sum(Ra[i][k] * Rb[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    t = [sum(Ra[i][k] * tb[k] for k in range(3)) + ta[i] for i in range(3)]
    return R, t


def read_obj(path):
    vs, ns, out_p, out_n, idx, seen = [], [], [], [], [], {}
    with open(path) as f:
        for line in f:
            if line.startswith('v '):
                vs.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('vn '):
                ns.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('f '):
                ids = []
                for tok in line.split()[1:]:
                    parts = tok.split('/')
                    vi = int(parts[0]) - 1
                    ni = int(parts[2]) - 1 if len(parts) > 2 and parts[2] else -1
                    key = (vi, ni)
                    if key not in seen:
                        seen[key] = len(out_p)
                        out_p.append(vs[vi])
                        out_n.append(ns[ni] if ni >= 0 else [0.0, 0.0, 1.0])
                    ids.append(seen[key])
                for k in range(1, len(ids) - 1):
                    idx += [ids[0], ids[k], ids[k + 1]]
    return out_p, out_n, idx


def convert(models_dir, name, out):
    root = ET.parse(os.path.join(models_dir, name, 'model.sdf')).getroot()
    model = root.find('model')
    bin_ = bytearray()
    views, accs, meshes, nodes, mats, matkey = [], [], [], [], [], {}

    def view(data, target):
        while len(bin_) % 4:
            bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(data), 'target': target})
        bin_.extend(data)
        return len(views) - 1

    for link in model.findall('link'):
        L = mat(pose(link))
        prims = []
        for vis in link.findall('visual'):
            uri = vis.find('geometry/mesh/uri')
            if uri is None:
                continue
            fn = os.path.join(models_dir, name, 'meshes', os.path.basename(uri.text.strip()))
            if not os.path.exists(fn):
                continue
            V = mat(pose(vis))
            R, t = V
            P, N, I = read_obj(fn)
            if not I:
                continue
            pa, na = array.array('f'), array.array('f')
            mn, mx = [1e9] * 3, [-1e9] * 3
            for p, n in zip(P, N):
                q = [sum(R[i][k] * p[k] for k in range(3)) + t[i] for i in range(3)]
                m = [sum(R[i][k] * n[k] for k in range(3)) for i in range(3)]
                g = (q[0], q[2], -q[1])  # Z-up -> Y-up
                pa.extend(g)
                na.extend((m[0], m[2], -m[1]))
                for i in range(3):
                    mn[i] = min(mn[i], g[i]); mx[i] = max(mx[i], g[i])
            ia = array.array('I', I)
            accs.append({'bufferView': view(pa.tobytes(), 34962), 'componentType': 5126, 'count': len(P), 'type': 'VEC3', 'min': mn, 'max': mx})
            ap = len(accs) - 1
            accs.append({'bufferView': view(na.tobytes(), 34962), 'componentType': 5126, 'count': len(N), 'type': 'VEC3'})
            an = len(accs) - 1
            accs.append({'bufferView': view(ia.tobytes(), 34963), 'componentType': 5125, 'count': len(I), 'type': 'SCALAR'})
            ai = len(accs) - 1
            me = vis.find('material')
            d = [0.8, 0.8, 0.8, 1.0]; metal, rough = 0.0, 0.6
            if me is not None:
                if me.find('diffuse') is not None:
                    d = [float(x) for x in me.find('diffuse').text.split()][:4]
                if me.find('pbr/metal/metalness') is not None:
                    metal = float(me.find('pbr/metal/metalness').text)
                if me.find('pbr/metal/roughness') is not None:
                    rough = float(me.find('pbr/metal/roughness').text)
            mname = os.path.basename(fn)[:-4].split('__')[-1]
            key = (mname, tuple(d), metal, rough)
            if key not in matkey:
                m = {'name': mname, 'pbrMetallicRoughness': {'baseColorFactor': d, 'metallicFactor': metal, 'roughnessFactor': rough}}
                if d[3] < 1:
                    m['alphaMode'] = 'BLEND'
                mats.append(m); matkey[key] = len(mats) - 1
            prims.append({'attributes': {'POSITION': ap, 'NORMAL': an}, 'indices': ai, 'material': matkey[key]})
        if not prims:
            continue
        # link pose is baked into vertices via translation node (keeps part names)
        Rl, tl = L
        # bake link rotation into vertices is skipped; use node matrix instead
        M = [[Rl[0][0], Rl[0][1], Rl[0][2]], [Rl[1][0], Rl[1][1], Rl[1][2]], [Rl[2][0], Rl[2][1], Rl[2][2]]]
        # convert link transform to Y-up: C*M*C^-1 where C maps (x,y,z)->(x,z,-y)
        C = [[1, 0, 0], [0, 0, 1], [0, -1, 0]]
        Ci = [[1, 0, 0], [0, 0, -1], [0, 1, 0]]
        MY = [[sum(C[i][a] * M[a][b] * Ci[b][j] for a in range(3) for b in range(3)) for j in range(3)] for i in range(3)]
        tY = [tl[0], tl[2], -tl[1]]
        meshes.append({'name': link.get('name'), 'primitives': prims})
        nodes.append({'name': link.get('name'), 'mesh': len(meshes) - 1,
                      'matrix': [MY[0][0], MY[1][0], MY[2][0], 0, MY[0][1], MY[1][1], MY[2][1], 0,
                                 MY[0][2], MY[1][2], MY[2][2], 0, tY[0], tY[1], tY[2], 1]})
    nodes.append({'name': name, 'children': list(range(len(nodes)))})
    while len(bin_) % 4:
        bin_.append(0)
    gl = {'asset': {'version': '2.0', 'generator': 'polycc sdf2glb'}, 'scene': 0,
          'scenes': [{'nodes': [len(nodes) - 1]}], 'nodes': nodes, 'meshes': meshes, 'materials': mats,
          'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    js = json.dumps(gl, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    with open(out, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)
    print(name, len(nodes) - 1, 'parts', os.path.getsize(out), 'bytes')


if __name__ == '__main__':
    convert(sys.argv[1], sys.argv[2], sys.argv[3])
