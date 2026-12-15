// Smart Lab Twin viewer: loads model.sdf + OBJ meshes and renders them with three.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { OBJLoader } from 'three/addons/OBJLoader.js';
import { RoomEnvironment } from 'three/addons/RoomEnvironment.js';

const $ = (id) => document.getElementById(id);
const canvas = $('c');

// ---------------------------------------------------------------- scene
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xb9bec6);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, 1, 0.001, 5000);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

scene.add(new THREE.HemisphereLight(0xffffff, 0x666a70, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);

const grid = new THREE.GridHelper(1, 20, 0x666666, 0x8a8f96);
scene.add(grid);

// SDF is Z-up; three.js is Y-up.
const world = new THREE.Group();
world.rotation.x = -Math.PI / 2;
scene.add(world);

function resize() {
  const r = canvas.parentElement.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ---------------------------------------------------------------- state
let MODELS = [];
let current = null;          // { name, root, links: Map, joints: [], meshes: [] }
let selected = null;
let animating = false;
const objCache = new Map();
const objLoader = new OBJLoader();

// ---------------------------------------------------------------- SDF parsing
const nums = (s, n) => {
  const a = (s || '').trim().split(/\s+/).filter(Boolean).map(Number);
  while (a.length < n) a.push(0);
  return a;
};
const text = (el, sel) => el.querySelector(sel)?.textContent;

function parseSDF(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const model = doc.querySelector('model');
  const links = [...model.querySelectorAll(':scope > link')].map((l) => ({
    name: l.getAttribute('name'),
    pose: nums(text(l, ':scope > pose'), 6),
    mass: Number(text(l, ':scope > inertial > mass') || 0),
    visuals: [...l.querySelectorAll(':scope > visual')].map((v) => {
      const m = v.querySelector('material');
      const diffuse = nums(text(m, 'diffuse'), 4);
      return {
        name: v.getAttribute('name'),
        uri: text(v, 'geometry mesh uri'),
        diffuse,
        emissive: nums(text(m, 'emissive'), 4),
        metalness: Number(text(m, 'pbr metal metalness') ?? 0),
        roughness: Number(text(m, 'pbr metal roughness') ?? 0.5),
        opacity: diffuse[3] || 1,
      };
    }),
  }));
  const joints = [...model.querySelectorAll(':scope > joint')].map((j) => ({
    name: j.getAttribute('name'),
    type: j.getAttribute('type'),
    parent: text(j, 'parent'),
    child: text(j, 'child'),
    axis: nums(text(j, 'axis xyz') || '0 0 1', 3),
    lower: Number(text(j, 'axis limit lower') ?? NaN),
    upper: Number(text(j, 'axis limit upper') ?? NaN),
  }));
  return { name: model.getAttribute('name'), links, joints };
}

function loadOBJ(url) {
  if (!objCache.has(url)) objCache.set(url, objLoader.loadAsync(url));
  return objCache.get(url).then((o) => o.clone(true));
}

function makeMaterial(v) {
  const [r, g, b] = v.diffuse;
  const emissive = v.emissive.slice(0, 3).some((x) => x > 0);
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace),
    metalness: v.metalness,
    roughness: Math.max(v.roughness, 0.04),
    transparent: v.opacity < 1,
    opacity: v.opacity,
    depthWrite: v.opacity >= 1,
    emissive: emissive ? new THREE.Color().setRGB(...v.emissive.slice(0, 3), THREE.SRGBColorSpace) : 0x000000,
    emissiveIntensity: emissive ? 0.8 : 0,
    side: THREE.DoubleSide,
  });
}

// ---------------------------------------------------------------- build model
async function buildModel(name) {
  const sdf = parseSDF(await (await fetch(`/models/${name}/model.sdf`)).text());
  const root = new THREE.Group();
  const links = new Map();
  const meshes = [];

  await Promise.all(sdf.links.map(async (L) => {
    const g = new THREE.Group();
    g.name = L.name;
    const [x, y, z, rr, pp, yy] = L.pose;
    g.position.set(x, y, z);
    g.quaternion.setFromEuler(new THREE.Euler(rr, pp, yy, 'ZYX'));
    g.userData = { link: L, vertices: 0 };
    for (const v of L.visuals) {
      const url = v.uri.replace(/^model:\/\//, '/models/');
      const obj = await loadOBJ(url);
      const mat = makeMaterial(v);
      obj.traverse((o) => {
        if (!o.isMesh) return;
        o.material = mat;
        o.castShadow = v.opacity >= 1;
        o.receiveShadow = true;
        o.userData.linkName = L.name;
        o.userData.baseEmissive = mat.emissive.clone();
        o.userData.baseIntensity = mat.emissiveIntensity;
        g.userData.vertices += o.geometry.attributes.position.count / 3;
        meshes.push(o);
      });
      g.add(obj);
    }
    const axes = new THREE.AxesHelper(1);
    axes.visible = $('opt-axes').checked;
    axes.userData.isPivot = true;
    g.add(axes);
    links.set(L.name, g);
    root.add(g);
  }));

  // Joint tree: re-parent children under their parent link, keeping world pose.
  root.updateMatrixWorld(true);
  const joints = [];
  for (const J of sdf.joints) {
    const parent = links.get(J.parent);
    const child = links.get(J.child);
    if (!parent || !child) continue;
    parent.attach(child);
    if (J.type === 'fixed') continue;
    const axis = new THREE.Vector3(...J.axis).normalize();
    let lo = J.lower, hi = J.upper;
    if (J.type === 'continuous' || !isFinite(lo) || !isFinite(hi)) {
      lo = J.type === 'prismatic' ? 0 : -Math.PI;
      hi = J.type === 'prismatic' ? 0.1 : Math.PI;
    }
    joints.push({
      ...J, lo, hi, value: 0, axisVec: axis, node: child,
      restPos: child.position.clone(), restQuat: child.quaternion.clone(),
    });
  }
  // Keep links ordered as in the SDF (Promise.all may reorder).
  const ordered = new Map(sdf.links.map((L) => [L.name, links.get(L.name)]));
  return { name, sdf, root, links: ordered, joints, meshes };
}

function setJoint(j, value) {
  j.value = value;
  if (j.type === 'prismatic') {
    const dir = j.axisVec.clone().applyQuaternion(j.restQuat);
    j.node.position.copy(j.restPos).addScaledVector(dir, value);
  } else {
    const q = new THREE.Quaternion().setFromAxisAngle(j.axisVec, value);
    j.node.quaternion.copy(j.restQuat).multiply(q);
  }
}

// ---------------------------------------------------------------- camera
function frame(obj) {
  const box = new THREE.Box3().setFromObject(obj, true);
  if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const radius = Math.max(size.length() / 2, 0.005);
  const dist = radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * 1.05;
  const dir = new THREE.Vector3(0.75, 0.55, 1.0).normalize();
  camera.position.copy(centre).addScaledVector(dir, dist);
  camera.near = dist / 1000;
  camera.far = dist * 100;
  camera.updateProjectionMatrix();
  controls.target.copy(centre);
  controls.update();

  const gsize = Math.pow(10, Math.ceil(Math.log10(Math.max(size.x, size.z) * 1.5)));
  grid.scale.setScalar(gsize);
  grid.position.set(centre.x, box.min.y - radius * 0.002, centre.z);

  sun.position.copy(centre).add(new THREE.Vector3(radius * 1.5, radius * 3, radius * 2));
  sun.target.position.copy(centre);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -radius * 1.5;
  sc.right = sc.top = radius * 1.5;
  sc.near = radius * 0.1;
  sc.far = radius * 8;
  sc.updateProjectionMatrix();
}

// ---------------------------------------------------------------- UI: list
function renderList(filter = '') {
  const f = filter.trim().toLowerCase();
  const list = $('list');
  list.innerHTML = '';
  let cat = null;
  for (const m of MODELS) {
    const hit = !f || m.name.includes(f) || m.description.toLowerCase().includes(f) || m.parts.some((p) => p.includes(f));
    if (!hit) continue;
    if (m.category !== cat) {
      cat = m.category;
      const h = document.createElement('h4');
      h.textContent = cat;
      list.appendChild(h);
    }
    const a = document.createElement('a');
    a.href = `#${m.name}`;
    a.dataset.name = m.name;
    a.innerHTML = `<span class="no">${m.no}</span><span>${m.name}</span>`;
    if (current?.name === m.name) a.classList.add('sel');
    list.appendChild(a);
  }
  renderGallery(f);
}

function renderGallery(f) {
  const g = $('gallery');
  g.innerHTML = '';
  for (const m of MODELS) {
    if (f && !(m.name.includes(f) || m.description.toLowerCase().includes(f) || m.parts.some((p) => p.includes(f)))) continue;
    const c = document.createElement('div');
    c.className = 'card';
    c.innerHTML = (m.thumb ? `<img loading="lazy" src="/thumbs/${m.name}.png" alt="">` : `<div class="ph">${m.name}</div>`)
      + `<div class="cap"><span>${m.name}</span><span class="muted">#${m.no}</span></div>`;
    c.onclick = () => { setMode('viewer'); location.hash = m.name; };
    g.appendChild(c);
  }
}

function setMode(mode) {
  $('gallery').hidden = mode !== 'gallery';
  $('btn-gallery').classList.toggle('active', mode === 'gallery');
  $('btn-grid').classList.toggle('active', mode !== 'gallery');
}

// ---------------------------------------------------------------- UI: model panels
function showInfo(meta, model) {
  $('info').hidden = false;
  $('m-title').textContent = meta.name;
  $('m-no').textContent = `#${meta.no} · ${meta.category}`;
  $('m-desc').textContent = meta.description;
  const moving = model.joints.length;
  $('m-stats').textContent = `${meta.parts.length} bahagian · ${meta.vertices.toLocaleString()} bucu · `
    + `${meta.triangles.toLocaleString()} segi tiga · ${moving} sendi bergerak${meta.static ? ' · statik' : ''}`;

  const ul = $('p-list');
  ul.innerHTML = '';
  $('p-count').textContent = `(${model.links.size})`;
  for (const [name, g] of model.links) {
    const li = document.createElement('li');
    li.dataset.name = name;
    li.innerHTML = `<span>${name}</span><span class="v">${g.userData.vertices.toLocaleString()} tri</span>`;
    li.onclick = () => select(selected === name ? null : name);
    ul.appendChild(li);
  }
  $('parts').hidden = false;

  const jl = $('j-list');
  jl.innerHTML = '';
  for (const j of model.joints) {
    const isRot = j.type !== 'prismatic';
    const d = document.createElement('div');
    d.className = 'joint';
    const fmt = (v) => isRot ? `${THREE.MathUtils.radToDeg(v).toFixed(0)}°` : `${(v * 1000).toFixed(0)} mm`;
    d.innerHTML = `<label><span>${j.child} <span class="muted">(${j.type})</span></span><span class="val">${fmt(0)}</span></label>`
      + `<input type="range" min="${j.lo}" max="${j.hi}" step="${(j.hi - j.lo) / 400}" value="${Math.min(Math.max(0, j.lo), j.hi)}">`;
    const input = d.querySelector('input');
    const val = d.querySelector('.val');
    input.oninput = () => { setJoint(j, Number(input.value)); val.textContent = fmt(Number(input.value)); };
    j.ui = { input, val, fmt };
    jl.appendChild(d);
  }
  $('joints').hidden = model.joints.length === 0;
}

function select(name) {
  selected = name;
  for (const o of current?.meshes || []) {
    const on = o.userData.linkName === name;
    o.material.emissive.copy(on ? new THREE.Color(0x2f6feb) : o.userData.baseEmissive);
    o.material.emissiveIntensity = on ? 0.6 : o.userData.baseIntensity;
  }
  document.querySelectorAll('#p-list li').forEach((li) => li.classList.toggle('sel', li.dataset.name === name));
  document.querySelector('#p-list li.sel')?.scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------------- load
async function open(name) {
  const meta = MODELS.find((m) => m.name === name);
  if (!meta) return;
  setMode('viewer');
  $('loading').hidden = false;
  animating = false;
  $('btn-animate').textContent = '▶ Animasi semua';
  try {
    const model = await buildModel(name);
    if (current) {
      world.remove(current.root);
      current.root.traverse((o) => { if (o.isMesh) o.material.dispose(); });
    }
    current = model;
    selected = null;
    world.add(model.root);
    applyOptions();
    frame(model.root);
    showInfo(meta, model);
    document.querySelectorAll('#list a').forEach((a) => a.classList.toggle('sel', a.dataset.name === name));
    document.querySelector('#list a.sel')?.scrollIntoView({ block: 'nearest' });
    document.title = `${name} – Smart Lab Twin`;
  } catch (e) {
    console.error(e);
    alert(`Gagal memuat ${name}: ${e.message}`);
  } finally {
    $('loading').hidden = true;
  }
}

function applyOptions() {
  if (!current) return;
  const wire = $('opt-wire').checked;
  const axes = $('opt-axes').checked;
  const box = new THREE.Box3().setFromObject(current.root);
  const s = Math.max(box.getSize(new THREE.Vector3()).length() * 0.06, 0.005);
  current.root.traverse((o) => {
    if (o.isMesh) o.material.wireframe = wire;
    if (o.userData.isPivot) { o.visible = axes; o.scale.setScalar(s); }
  });
  grid.visible = $('opt-grid').checked;
  controls.autoRotate = $('opt-rotate').checked;
}

// ---------------------------------------------------------------- picking
const ray = new THREE.Raycaster();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!current || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hit = ray.intersectObjects(current.meshes, false).find((h) => h.object.visible);
  select(hit ? hit.object.userData.linkName : null);
});

// ---------------------------------------------------------------- wiring
$('search').addEventListener('input', (e) => renderList(e.target.value));
$('btn-grid').onclick = () => setMode('viewer');
$('btn-gallery').onclick = () => setMode('gallery');
['opt-wire', 'opt-axes', 'opt-grid', 'opt-rotate'].forEach((id) => $(id).addEventListener('change', applyOptions));
$('btn-reset').onclick = () => current && frame(current.root);
$('btn-shot').onclick = () => {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.download = `${current?.name || 'render'}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
};
$('btn-animate').onclick = () => {
  animating = !animating;
  $('btn-animate').textContent = animating ? '■ Henti' : '▶ Animasi semua';
  if (!animating && current) for (const j of current.joints) { setJoint(j, Math.min(Math.max(0, j.lo), j.hi)); syncSlider(j); }
};
window.addEventListener('hashchange', () => open(decodeURIComponent(location.hash.slice(1))));
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || !current) return;
  const i = MODELS.findIndex((m) => m.name === current.name);
  if (e.key === 'ArrowDown' || e.key === 'j') location.hash = MODELS[(i + 1) % MODELS.length].name;
  if (e.key === 'ArrowUp' || e.key === 'k') location.hash = MODELS[(i - 1 + MODELS.length) % MODELS.length].name;
});

function syncSlider(j) {
  if (!j.ui) return;
  j.ui.input.value = j.value;
  j.ui.val.textContent = j.ui.fmt(j.value);
}

const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  if (animating && current) {
    current.joints.forEach((j, k) => {
      const s = 0.5 - 0.5 * Math.cos(t * 1.2 + k * 0.7);
      setJoint(j, j.type === 'continuous' ? ((t * 2 + k) % (2 * Math.PI)) - Math.PI : j.lo + (j.hi - j.lo) * s);
      syncSlider(j);
    });
  }
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- boot
(async () => {
  resize();
  MODELS = await (await fetch('/api/models')).json();
  renderList();
  tick();
  const start = decodeURIComponent(location.hash.slice(1));
  open(MODELS.some((m) => m.name === start) ? start : MODELS.find((m) => m.name === 'car_sedan')?.name || MODELS[0].name);
})();
