import * as THREE from '../vendor/three.module.min.js';
import { createStylizedPerson, createCanvasSign } from './character-builder.js?v=2';
import { MAIN_ROOM_EXHIBITS } from '../data/portfolio-data.js';

const PI = Math.PI, TAU = 2 * PI;
const brass = 0xd59b53, steel = 0x8596a8, ink = 0x17212c, cyan = 0x63edff, amber = 0xffb14f;

// Both galleries use the same shell, fixtures and collision conventions. Furniture
// is modelled facing local +Z, then the whole station is turned towards the aisle.
export function createRoomKit(room, exhibits) {
  const fun = room === 'fun_room';
  const group = new THREE.Group();
  group.name = room;
  const colliders = [], interactables = [], animations = [];
  const cube = new THREE.BoxGeometry(), ball = new THREE.SphereGeometry(1, 12, 8);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 16);
  const plane = new THREE.PlaneGeometry();
  const finishes = {
    matte: new THREE.MeshLambertMaterial(),
    alloy: new THREE.MeshStandardMaterial({ metalness: 0.48, roughness: 0.32 }),
    lit: new THREE.MeshBasicMaterial({ toneMapped: false })
  };
  const instances = new WeakMap(), moving = new WeakSet(), materials = new Map();
  const animate = fn => animations.push(fn);
  function motion(obj) {
    moving.add(obj);
    return obj;
  }
  function put(parent, obj, x, y, z) {
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  const node = (p, x = 0, y = 0, z = 0) => put(p, new THREE.Group(), x, y, z);
  function shape(p, geo, color, x, y, z, style = 'matte') {
    const key = style + color;
    if (!materials.has(key)) {
      const mat = finishes[style].clone();
      mat.color.set(color);
      materials.set(key, mat);
    }
    const m = put(p, new THREE.Mesh(geo, materials.get(key)), x, y, z);
    instances.set(m, style);
    return m;
  }
  function box(p, c, x, y, z, w, h, d, style) {
    const m = shape(p, cube, c, x, y, z, style);
    m.scale.set(w, h, d);
    return m;
  }
  function orb(p, c, x, y, z, r, style, ry = r, rz = r) {
    const m = shape(p, ball, c, x, y, z, style);
    m.scale.set(r, ry, rz);
    return m;
  }
  function drum(p, c, x, y, z, r, h, style) {
    const m = shape(p, cylinder, c, x, y, z, style);
    m.scale.set(r, h, r);
    return m;
  }
  function link(p, c, a, b, r, style) {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = drum(p, c, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2, r, d.length(), style);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  }
  function ring(p, c, x, y, z, r, tube, style) {
    return shape(p, new THREE.TorusGeometry(r, tube, 6, 32), c, x, y, z, style);
  }

  // Keep each exhibit independently raycastable. Never bake across an animated
  // pivot or into the externally owned character rigs.
  function batch(root) {
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    const sets = new Map();
    function collect(obj) {
      if (moving.has(obj)) {
        if (obj.isGroup) batch(obj);
        return;
      }
      const style = instances.get(obj);
      if (style) {
        const key = obj.geometry.id + style;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(obj);
      }
      obj.children.forEach(collect);
    }
    root.children.forEach(collect);
    for (const meshes of sets.values()) {
      if (meshes.length < 2) continue;
      const first = meshes[0];
      const mesh = new THREE.InstancedMesh(first.geometry, finishes[instances.get(first)], meshes.length);
      const local = new THREE.Matrix4();
      meshes.forEach((m, i) => {
        mesh.setMatrixAt(i, local.multiplyMatrices(inverse, m.matrixWorld));
        mesh.setColorAt(i, m.material.color);
        m.removeFromParent();
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      root.add(mesh);
    }
  }
  function panel(p, map, x, y, z, w, h) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 2;
    const mesh = put(p, new THREE.Mesh(plane, new THREE.MeshBasicMaterial({
      map, transparent: true, toneMapped: false
    })), x, y, z);
    mesh.scale.set(w, h, 1);
    return mesh;
  }
  function sign(p, lines, x, y, z, w, h, color = 0xffe2a3, bg = '#111b25') {
    const width = w >= 3 ? 1536 : w > 1 ? 1024 : 512;
    return panel(p, createCanvasSign(lines, {
      width, height: Math.max(64, Math.round(width*h/w)), bg,
      border: '#' + new THREE.Color(color).getHexString(),
      titleColor: '#' + new THREE.Color(color).getHexString(), subColor: '#e7f1ec', align: 'center'
    }), x, y, z, w, h);
  }
  function artwork(p, x, y, z, w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = Math.round(768*h/w);
    draw(canvas.getContext('2d'), canvas.width, canvas.height);
    return panel(p, new THREE.CanvasTexture(canvas), x, y, z, w, h);
  }
  const radial = document.createElement('canvas');
  radial.width = radial.height = 96;
  const ctx = radial.getContext('2d');
  const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.4, '#ffffff70');
  grad.addColorStop(1, '#ffffff00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  const glowMap = new THREE.CanvasTexture(radial);
  function glow(p, c, x, y, z, size, opacity = 0.45) {
    const m = put(p, new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowMap, color: c, transparent: true, blending: THREE.AdditiveBlending,
      depthWrite: false, opacity, toneMapped: false
    })), x, y, z);
    m.scale.setScalar(size);
    m.raycast = () => {};
    return m;
  }
  function pool(p, x, y, z, w, d, color = 0, opacity = 0.8) {
    const m = panel(p, glowMap, x, y, z, w, d);
    m.rotation.x = -PI/2;
    m.material.color.set(color);
    m.material.opacity = opacity;
    m.raycast = () => {};
    m.material.depthWrite = false;
    if (color) m.material.blending = THREE.AdditiveBlending;
    return m;
  }
  const light = (p, c, x, y, z, power, reach) => put(p, new THREE.PointLight(c, power, reach), x, y, z);
  function person(p, pose, accessory, x, z, yaw, shirtColor, accentColor, scale = 1) {
    const actor = createStylizedPerson({
      pose, accessory, skinColor: 0xb97850, shirtColor, accentColor,
      pantsColor: 0x253044, hairColor: 0x251b22, scale
    });
    const seatLift = pose === 'seated_write' ? 0.145 : pose === 'seated_draw' ? 0.205 : 0;
    put(p, actor.group, x, seatLift, z).rotation.y = yaw;
    actor.group.traverse(m => { if (m.isMesh) m.castShadow = false; });
    animate(t => actor.update(t));
    if (pose.startsWith('seated')) {
      drum(p, 0x66392e, x, 0.42+seatLift, z, 0.28, 0.1);
      drum(p, ink, x, (0.42+seatLift)/2, z, 0.07, 0.42+seatLift, 'alloy');
      drum(p, ink, x, 0.035, z, 0.28, 0.06, 'alloy');
    }
    return actor;
  }
  function collider(p, x, z, w, d) {
    const center = p.localToWorld(new THREE.Vector3(x, 0, z));
    const cos = Math.abs(Math.cos(p.rotation.y)), sin = Math.abs(Math.sin(p.rotation.y));
    const dx = (w*cos + d*sin)/2, dz = (d*cos + w*sin)/2;
    // Round away trigonometric residue at the exact door jambs.
    const mm = n => Math.round(n*1000)/1000;
    colliders.push({ minX: mm(center.x-dx), maxX: mm(center.x+dx), minZ: mm(center.z-dz), maxZ: mm(center.z+dz) });
  }

  const shell = node(group);
  const cx = fun ? -6 : 6, door = fun ? -4.1 : 4.1;
  const left = cx - 5.5, right = cx + 5.5;
  const accent = fun ? 0x65efbd : cyan;
  const wall = fun ? 0x252343 : 0x303845;
  box(shell, fun ? 0x281919 : 0x262d35, cx, -0.065, -13, 11, 0.12, 13);
  if (fun) {
    const boards = [0x603b36, 0x684039, 0x573532, 0x74483b, 0x603930];
    for (let i = 0; i < 44; i++) {
      for (let j = -1; j < 5; j++) {
        const a = -19.5 + 3.25*j + (i%3)*1.08;
        const start = Math.max(a, -19.5), end = Math.min(a+3.25, -6.5);
        if (end > start) box(shell, boards[(i*3+j+5)%5], left+0.125+i*0.25, -0.01,
          (start+end)/2, 0.246, 0.02, end-start-0.006);
      }
    }
  } else {
    for (let i = 0; i < 11; i++) for (let j = 0; j < 13; j++) {
      box(shell, (i+j*3)%5 ? 0x414952 : 0x454d56, left+i+0.5, -0.01, -19+j, 0.992, 0.02, 0.992);
    }
  }
  box(shell, 0x181e2b, cx, 4.46, -13, 11.2, 0.12, 13.2);
  function partition(x, z, w, angle) {
    const p = node(shell, x, 0, z);
    p.rotation.y = angle;
    box(p, wall, 0, 2.2, -0.06, w, 4.4, 0.16);
    collider(p, 0, 0, w, 0.16);
    const count = Math.ceil(w/1.18);
    for (let i = 0; i < count; i++) {
      const pos = w*((i+0.5)/count-0.5);
      box(p, fun ? 0x302e50 : 0x3b4350, pos, 2.68, 0.028, w/count-0.024, 2.81, 0.042);
      for (let j = 0; j < 5; j++) {
        box(p, fun ? 0x312736 : j%2 ? 0x8e5439 : 0x9f6544,
          pos+(j-2)*w/count/5, 0.62, 0.034, w/count/5-0.008, 1.24, 0.064);
      }
    }
    box(p, ink, 0, 0.09, 0.05, w, 0.18, 0.11);
    box(p, brass, 0, 1.225, 0.054, w, 0.07, 0.1, 'alloy');
    box(p, accent, 0, 1.28, 0.067, w, 0.018, 0.03, 'lit');
    box(p, fun ? 0xb184ff : 0xffce88, 0, 4.06, 0.06, w, 0.038, 0.03, 'lit');
  }
  partition(cx, -19.5, 11, 0);
  partition(left, -13, 13, PI/2);
  partition(right, -13, 13, -PI/2);
  partition((left+door-0.82)/2, -6.76, door-0.82-left, PI);
  partition((right+door+0.82)/2, -6.76, right-door-0.82, PI);
  box(shell, wall, door, 3.62, -6.76, 1.64, 1.56, 0.16);
  sign(shell, ['← MAIN HALL'], door, 3.04, -6.87, 1.58, 0.32).rotation.y = PI;
  sign(shell, [fun ? 'FUN ROOM · PASSION PROJECTS & EXPERIMENTS' : 'MAIN ROOM · INFERENCE & OSS WORKSHOP'],
    fun ? cx+0.71 : cx, fun ? 3.61 : 3.13, -19.39, 7.1, 0.58, accent);
  for (const z of [-8.4, -12.9, -17.4]) {
    box(shell, ink, cx, 4.25, z, 11, 0.24, 0.2, 'alloy');
    box(shell, steel, cx, 4.12, z, 10.9, 0.035, 0.24, 'alloy');
    for (const k of [-4, -1.8, 1.8, 4]) {
      const fixture = node(shell, cx+k, 4, z);
      fixture.rotation.z = -Math.sign(k)*0.34;
      drum(fixture, ink, 0, 0, 0, 0.095, 0.26);
      drum(fixture, 0xffdfa8, 0, -0.136, 0, 0.078, 0.016, 'lit');
    }
  }

  function station(key, caption, x, z, yaw, w, d, height, color, top = 0x905839, focus = 1.32) {
    const p = node(group, x, 0, z);
    p.name = key;
    p.rotation.y = yaw;
    motion(p);
    collider(p, 0, 0, w+0.06, d+0.06);
    const { title } = exhibits[key];
    interactables.push({ id: key, type: 'exhibit', room, title, prompt: 'Explore ' + title,
      object: p, focusPoint: new THREE.Vector3(x, focus, z), radius: 2.8, dataKey: key });
    pool(p, 0, 0.018, 0, w+1.3, d+1.45);
    if (fun) {
      box(p, 0x352340, 0, 0.004, 0, w+0.78, 0.008, d+0.82);
      for (const s of [-1, 1]) {
        box(p, color, 0, 0.009, s*(d/2+0.31), w+0.58, 0.003, 0.018);
        box(p, color, s*(w/2+0.29), 0.009, 0, 0.018, 0.003, d+0.62);
      }
    }
    box(p, top, 0, height-0.067, 0, w, 0.134, d);
    box(p, ink, 0, height-0.19, 0, w-0.07, 0.13, d-0.07, 'alloy');
    box(p, color, 0, height-0.14, 0, w-0.04, 0.022, d-0.04, 'lit');
    for (const side of [-1, 1]) {
      for (const end of [-1, 1]) {
        const lx = side*(w/2-0.145), lz = end*(d/2-0.145);
        box(p, ink, lx, (height-0.13)/2, lz, 0.125, height-0.13, 0.125, 'alloy');
        pool(p, lx, 0.014, lz, 0.48, 0.44, 0, 0.66);
        box(p, brass, lx, 0.075, lz, 0.136, 0.11, 0.136, 'alloy');
      }
      box(p, ink, side*(w/2-0.145), 0.21, 0, 0.1, 0.085, d-0.25);
    }
    const bw = Math.min(w-0.16, 1.85);
    const plate = node(p, 0, height-0.125, d/2+0.035);
    plate.rotation.x = -0.22;
    box(plate, brass, 0, 0, 0, bw, 0.255, 0.04, 'alloy');
    sign(plate, [caption], 0, 0, 0.022, bw-0.035, 0.225, fun ? color : 0xffdda3);
    // Baked pools keep a dedicated warm accent at every bench without shadow maps.
    pool(p, 0, height+0.004, 0, w, d, 0xffbe77, 0.21);
    if (!fun) {
      drum(p, ink, 0, 3.98, 0, 0.017, 0.84);
      drum(p, brass, 0, 3.62, 0, 0.085, 0.16, 'alloy');
      shape(p, new THREE.CylinderGeometry(0.1, 0.33, 0.2, 24), ink, 0, 3.47, 0);
      drum(p, 0xffda97, 0, 3.364, 0, 0.314, 0.018, 'lit');
      glow(p, 0xffce88, 0, 3.32, 0, 1.2, 0.33);
    }
    return p;
  }
  function finish() {
    batch(group);
    let time = 0;
    function update(dt, elapsed) {
      const step = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.05)) : 0;
      time += step;
      for (const fn of animations) fn(time, step);
    }
    update(0, 0);
    return { group, colliders, interactables, update };
  }
  return { shell, node, put, box, orb, drum, link, ring, shape, panel, sign, artwork, glow, pool,
    light, motion, animate, person, collider, station, finish };
}

// Repaint the enamel readouts only when a switch changes or a receipt arrives.
function readout(k, p, x, y, z, w, h, flaps = false) {
  const canvas = document.createElement('canvas');
  const width = canvas.width = w > 2 ? 1536 : 1024;
  const height = canvas.height = Math.round(width*h/w);
  const ctx = canvas.getContext('2d'), map = new THREE.CanvasTexture(canvas);
  k.box(p, brass, x, y, z-0.05, w+0.06, h+0.06, 0.09, 'alloy');
  k.panel(p, map, x, y, z, w, h).material.transparent = false;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  return (color, ...rows) => {
    const accent = '#' + new THREE.Color(color).getHexString();
    ctx.fillStyle = '#07101b';
    ctx.fillRect(0, 0, width, height);
    const row = height/rows.length;
    rows.forEach((text, i) => {
      const cy = (i+0.5)*row;
      ctx.font = 'bold ' + row*0.73 + 'px monospace';
      const size = row*0.73*Math.min(1, width*0.93/ctx.measureText(text).width);
      ctx.font = 'bold ' + size + 'px monospace';
      ctx.fillStyle = '#202e3c';
      if (flaps) {
        const cell = ctx.measureText(text).width/text.length;
        for (let j = 0; j < text.length; j++)
          ctx.fillRect(width/2+(j-text.length/2)*cell+1, cy-row*0.46, cell-2, row*0.92);
      } else ctx.fillRect(width*0.02, cy-row*0.44, width*0.96, row*0.88);
      ctx.fillStyle = i ? '#fff4d7' : accent;
      ctx.fillText(text, width/2, cy+size*0.045);
      if (flaps) {
        ctx.fillStyle = '#060b1288';
        ctx.fillRect(0, cy, width, 3);
      }
    });
    map.needsUpdate = true;
  };
}

// Animated lights bypass the kit's static batch. All positions are station-local.
function lightBlocks(k, p, count, color) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ color, toneMapped: false }), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 2);
  p.add(mesh);
  const matrix = new THREE.Matrix4();
  function place(i, x, y, z, w, h, d) {
    mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
  }
  return { mesh, place };
}

function railway(k) {
  const { station, node, box, drum, sign, glow, shape, orb, ring, animate, motion, person, collider, light } = k;
  const p = station('vllm_train', 'vLLM EXPRESS', 3.6, -12.6, 0, 3.4, 2, 0.91, cyan);
  box(p, 0x214243, 0, 0.927, 0, 3.28, 0.034, 1.89);
  light(p, 0xffbe79, 0, 2.8, 0, 5, 4.6);
  // Parameterise by distance, so couplings stay together even on the bends.
  const straight = 1.62, radius = 0.69, half = straight + PI*radius;
  function place(obj, distance, y, offset = 0) {
    const s = THREE.MathUtils.euclideanModulo(distance, half*2);
    const back = s >= half, u = s % half;
    const a = Math.max(0, (u-straight)/radius);
    const x = u < straight ? u-straight/2 : straight/2 + (radius+offset)*Math.sin(a);
    const z = (radius+offset)*Math.cos(a);
    obj.position.set(back ? -x : x, y, back ? -z : z);
    obj.rotation.y = a + (back ? PI : 0);
    return obj;
  }
  for (let i = 0; i < 76; i++) {
    place(box(p, 0x553527, 0, 0, 0, 0.059, 0.028, 0.33), i*half/38, 0.958);
  }
  for (const offset of [-0.093, 0.093]) {
    const path = [];
    for (let i = 0; i < 96; i++) path.push(place(new THREE.Object3D(), i*half/48, 0.989, offset).position);
    shape(p, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, true), 112, 0.018, 6, true),
      brass, 0, 0, 0, 'alloy');
  }
  const cars = [];
  for (let i = 0; i < 3; i++) {
    const car = motion(node(p));
    cars.push(car);
    box(car, ink, 0, 0.096, 0, 0.47, 0.07, 0.235, 'alloy');
    for (const x of [-0.145, 0.145]) for (const z of [-0.1, 0.1]) {
      drum(car, steel, x, 0.05, z, 0.055, 0.04, 'alloy').rotation.x = PI/2;
      drum(car, brass, x, 0.05, z*1.21, 0.023, 0.012, 'alloy').rotation.x = PI/2;
    }
    box(car, i ? 0x125075 : 0xc95128, -0.026, 0.186, 0, 0.424, 0.12, 0.24, 'alloy');
    box(car, i ? cyan : amber, -0.026, 0.26, 0, 0.41, 0.066, 0.208, 'lit');
    for (let j = 0; j <= 4; j++) box(car, ink, j*0.1-0.226, 0.26, 0, 0.015, 0.08, 0.22);
    box(car, ink, -0.026, 0.311, 0, 0.44, 0.045, 0.25, 'alloy');
    for (const s of [-1, 1]) {
      sign(car, ['vLLM EXPRESS'], -0.026, 0.18, s*0.121, 0.36, 0.073, i ? cyan : amber)
        .rotation.y = s === 1 ? 0 : PI;
    }
    if (!i) {
      orb(car, 0xd65c30, 0.18, 0.18, 0, 0.136, 'alloy', 0.1, 0.121);
      orb(car, 0xfffacf, 0.306, 0.187, 0, 0.032, 'lit');
      glow(car, 0xffe395, 0.32, 0.19, 0, 0.4);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.64, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xffecac, opacity: 0.14, transparent: true,
          depthWrite: false, blending: THREE.AdditiveBlending }));
      k.put(car, cone, 0.63, 0.18, 0).rotation.z = PI/2;
    }
  }
  const sparks = Array.from({ length: 16 }, (_, i) =>
    motion(orb(p, i%2 ? cyan : amber, 0, 0, 0, 0.017, 'lit')));
  const mint = 0x81ffd2;
  const board = readout(k, p, 0, 1.97, -0.32, 2.44, 0.49, true);
  for (const x of [-1.02, 1.02]) {
    drum(p, brass, x, 1.33, -0.37, 0.024, 0.78, 'alloy');
    drum(p, ink, x, 0.98, -0.37, 0.08, 0.08, 'alloy');
  }
  const segments = lightBlocks(k, p, 64, cyan);
  const siding = motion(node(p, 0, 0.95, -0.1));
  box(siding, ink, 0, 0.109, 0, 1.36, 0.216, 0.49, 'alloy');
  sign(siding, ['HOST MEMORY'], 0, 0.115, 0.248, 1.08, 0.165, amber);
  for (const z of [-0.18, 0.18]) box(siding, brass, 0, 0.228, z, 1.48, 0.03, 0.035, 'alloy');
  for (let i = 0; i < 8; i++) {
    box(siding, steel, (i-3.5)*0.155, 0.25, 0, 0.124, 0.062, 0.31, 'alloy');
    box(siding, amber, (i-3.5)*0.155, 0.285, 0, 0.082, 0.012, 0.22, 'lit');
  }
  const payload = lightBlocks(k, p, 8, amber);
  const gates = motion(node(p, 0, 0.944, radius));
  const arches = [-1, 0, 1].map(i => {
    const arch = motion(node(gates, i*0.63));
    const color = i ? mint : 0xffda78;
    for (const s of [-1, 1]) box(arch, color, 0, 0.265, s*0.206, 0.033, 0.53, 0.027, 'lit');
    box(arch, color, 0, 0.53, 0, 0.033, 0.028, 0.44, 'lit');
    return arch;
  });
  const fusion = glow(gates, mint, 0, 0.53, 0, 0.83);
  person(p, 'standing_tune', 'glasses', -2.035, -0.48, 1.06, 0x387080, amber);
  collider(p, -2.015, -0.48, 0.72, 0.86);
  box(p, ink, -1.678, 0.941, -0.246, 0.172, 0.204, 0.483, 'alloy');
  const tuner = motion(node(p, -1.715, 1.029, -0.259));
  drum(tuner, steel, 0, 0.051, 0, 0.019, 0.102, 'alloy');
  ring(tuner, brass, 0, 0.104, 0, 0.047, 0.014, 'alloy');
  const routes = {
    split_kv: [cyan, '64-SEG SPLIT-KV DECODE', '137 µs → 75 µs · SM89 L40S'],
    ple_offload: [amber, 'QWEN4 PLE HOST OFFLOAD', '75 → 608 TOK/S · 8.1× C16'],
    softcap: [mint, 'FUSED TRITON SOFTCAP', '2.9× KERNEL · 1.0× E2E DECODE']
  };
  let distance = 0, mode, notch;
  function setVllmMode(next) {
    if (!Object.hasOwn(routes, next) || mode === next) return;
    mode = next;
    board(...routes[mode]);
    segments.mesh.visible = mode === 'split_kv';
    siding.visible = payload.mesh.visible = mode === 'ple_offload';
    gates.visible = mode === 'softcap';
    notch = gates.visible ? -0.78 : siding.visible ? 0 : 0.78;
  }
  setVllmMode('split_kv');
  tuner.rotation.z = notch;
  animate((t, dt) => {
    const boost = gates.visible ? 0 : Math.pow((1+Math.sin(t*1.7))/2, 3);
    distance = (distance + dt*(1.18+boost*2.5)) % (2*half);
    tuner.rotation.z = THREE.MathUtils.damp(tuner.rotation.z, notch, 8, dt);
    cars.forEach((car, i) => place(car, distance-i*0.555, 1.009));
    if (segments.mesh.visible) {
      // Eight staggered banks fan out from one port, then reduce into the moving engine.
      const engine = cars[0].position;
      for (let i = 0; i < 64; i++) {
        const lane = (i%8)-3.5, u = (0.67*t+Math.floor(i/8)/8)%1;
        const fan = THREE.MathUtils.smoothstep(u, 0, 0.24);
        const merge = THREE.MathUtils.smoothstep(u, 0.62, 1);
        const x = THREE.MathUtils.lerp(-0.92+2.4*u, engine.x, merge);
        const y = 1.35+lane*0.048*fan*(1-merge);
        const size = Math.min(1, u*18, (1-u)*18);
        segments.place(i, x, y, -lane*0.06*fan*(1-merge)+engine.z*merge, 0.083*size, 0.025*size, 0.039*size);
      }
      segments.mesh.instanceMatrix.needsUpdate = true;
    } else if (siding.visible) {
      for (let i = 0; i < 8; i++) {
        const car = cars[1+i%2].position, u = 0.5-0.5*Math.cos(4*t+i*TAU/8);
        payload.place(i, THREE.MathUtils.lerp((i-3.5)*0.155, car.x, u),
          1.27+0.1*u+u*(1-u)*1.15, -0.1*(1-u)+car.z*u, 0.093, 0.064, 0.082);
      }
      payload.mesh.instanceMatrix.needsUpdate = true;
    } else {
      // Lock the gate before the locomotive arrives and hold until the last car clears.
      const delta = Math.abs(distance-1.36);
      const gap = 0.63*THREE.MathUtils.smoothstep(Math.min(delta, 2*half-delta), 0.96, 2.32);
      arches[0].position.x = -gap;
      arches[2].position.x = gap;
      arches[0].visible = arches[2].visible = gap > 0.025;
      arches[1].scale.x = 1+2*(1-gap/0.63);
      fusion.material.opacity = 0.84-gap;
    }
    sparks.forEach((s, i) => {
      const f = (t*2.7+i/16)%1;
      place(s, distance-1.36-f*(0.42+boost), 1.06+f*0.16, (i%2 ? 1 : -1)*(0.07+f*0.08));
      s.scale.set(0.05, 0.012, 0.012).multiplyScalar((1-f)*(1+boost));
    });
  });
  return { setVllmMode, getVllmState: () => ({ mode }) };
}

function drafting(k) {
  const { station, node, box, drum, ring, sign, motion, animate, person, collider, light } = k;
  const red = 0xff6649;
  const p = station('vulkan_parts', 'VULKAN · LFM2', 9.4, -10.5, -PI/2, 2.4, 1.3, 0.92, red, 0x414b58);
  const board = node(p, -0.35, 1.19, -0.06);
  board.rotation.x = -1.08;
  box(board, ink, 0, 0, 0, 1.48, 1.02, 0.07);
  sign(board, ['VULKAN  /  LFM2', 'CONVOLUTION · 03'], 0, 0.34, 0.039, 1.35, 0.26, red, '#361724');
  for (let i = 0; i < 14; i++) {
    box(board, 0x833b3c, i*0.1-0.65, -0.14, 0.037, 0.004, 0.61, 0.005, 'lit');
    if (i < 7) box(board, 0x833b3c, 0, i*0.1-0.44, 0.037, 1.35, 0.004, 0.005, 'lit');
  }
  for (const x of [-0.385, 0, 0.385]) {
    ring(board, red, x, -0.14, 0.05, 0.161, 0.008, 'lit');
    ring(board, amber, x, -0.14, 0.05, 0.099, 0.005, 'lit');
    box(board, red, x, -0.14, 0.05, 0.084, 0.084, 0.01, 'lit');
  }
  light(p, 0xff663e, 0, 1.94, 0.28, 2, 2.9);
  for (let i = 0; i < 3; i++) {
    const gear = motion(node(p, -0.69+i*0.36, 1.8, 0.025));
    ring(gear, i === 1 ? brass : steel, 0, 0, 0, 0.13, 0.034, 'alloy');
    ring(gear, red, 0, 0, 0.033, 0.124, 0.009, 'lit');
    drum(gear, amber, 0, 0, 0, 0.049, 0.09, 'lit').rotation.x = PI/2;
    for (let j = 0; j < 12; j++) {
      const tooth = node(gear);
      tooth.rotation.z = TAU*j/12;
      box(tooth, steel, 0, 0.169, 0, 0.043, 0.054, 0.057, 'alloy');
      if (!(j%2)) box(tooth, brass, 0, 0.075, 0, 0.024, 0.1, 0.033, 'alloy');
    }
    animate(t => {
      gear.rotation.z = i === 1 ? -t+PI/12 : t;
      gear.position.y = 1.84+0.058*Math.sin(t*2);
    });
  }
  const vise = node(p, 0.72, 0.92, 0.02);
  drum(vise, ink, 0, 0.05, 0, 0.276, 0.1, 'alloy');
  for (const s of [-1, 1]) box(vise, steel, 0, 0.163, s*0.113, 0.49, 0.2, 0.09, 'alloy');
  drum(vise, brass, 0, 0.155, 0.23, 0.033, 0.3, 'alloy').rotation.x = PI/2;
  box(vise, 0x163737, 0, 0.414, 0, 0.75, 0.46, 0.08);
  for (let i = 0; i < 19; i++) box(vise, steel, -0.334+i*0.037, 0.535, 0.074, 0.018, 0.15, 0.08, 'alloy');
  sign(vise, ['RX 560X / LFM2'], 0, 0.365, 0.046, 0.67, 0.12, red);
  for (let i = 0; i < 3; i++) {
    const chip = motion(node(vise, (i-1)*0.235, 0.86, 0));
    box(chip, ink, 0, 0, 0, 0.17, 0.17, 0.048);
    box(chip, red, 0, 0, 0, 0.105, 0.105, 0.065, 'lit');
    animate(t => { chip.rotation.y = t+i; chip.position.y = 0.89+0.054*Math.sin(2*t+i); });
  }
  box(p, steel, 0.36, 0.94, 0.51, 0.56, 0.025, 0.043, 'alloy');
  for (const x of [0.115, 0.28]) box(p, steel, x, 0.94, 0.48, 0.032, 0.03, 0.18, 'alloy');
  person(p, 'standing_draft', 'headset', -1.47, 0.125, 1.32, 0xac4831, red);
  collider(p, -1.47, 0.125, 0.67, 0.87);
}

function journal(k) {
  const { station, node, box, drum, orb, sign, light, glow, motion, animate, person, collider } = k;
  const p = station('lighteval_journal', 'LIGHTEVAL · hosted_vllm', 2.1, -9.2, PI/2, 2.1, 1.12, 0.78, amber);
  const book = node(p, 0.03, 0.79, -0.07);
  book.rotation.y = -0.09;
  box(book, 0x572219, 0, 0.021, 0, 1.13, 0.042, 0.82);
  for (const s of [-1, 1]) {
    const page = node(book, s*0.27, 0.081, 0);
    page.rotation.z = s*0.067;
    box(page, 0xffe7bc, 0, 0, 0, 0.528, 0.087, 0.76);
    for (let j = 0; j < 12; j++) {
      box(page, 0x745144, -0.024, 0.045, j*0.042-0.16, 0.34+0.065*Math.sin(j*9), 0.003, 0.007);
    }
    sign(page, [s < 0 ? 'LIGHTEVAL' : 'hosted_vllm'], 0, 0.046, -0.28, 0.45, 0.1, 0x6b3821, '#ffe7bc')
      .rotation.x = -PI/2;
  }
  const pageTurn = motion(node(book, 0, 0.136, 0));
  box(pageTurn, 0xffe5ad, 0.25, 0, 0, 0.495, 0.004, 0.73);
  animate(t => {
    const f = (t%7)/7;
    pageTurn.visible = f > 0.8;
    pageTurn.rotation.z = (f-0.8)*5*PI;
  });
  const lamp = node(p, -0.76, 0.78, -0.21);
  drum(lamp, brass, 0, 0.035, 0, 0.155, 0.07, 'alloy');
  drum(lamp, brass, 0, 0.295, 0, 0.027, 0.58, 'alloy');
  orb(lamp, 0x0c8056, 0, 0.585, 0.066, 0.25, 'alloy', 0.14, 0.154);
  orb(lamp, 0xffe7a5, 0, 0.515, 0.07, 0.204, 'lit', 0.086, 0.128);
  glow(lamp, amber, 0, 0.461, 0.08, 0.66);
  drum(p, ink, -0.78, 0.841, 0.218, 0.081, 0.122, 'alloy');
  drum(p, brass, -0.78, 0.9, 0.218, 0.063, 0.025, 'alloy');
  for (let i = 0; i < 6; i++) box(p, i%2 ? 0xffedcc : 0xb9976c, 0.81, 0.802+i*0.042, 0,
    0.34, 0.04, 0.54).rotation.y = i*0.042;
  person(p, 'seated_write', undefined, 0.04, -0.76, 0.05, 0x475879, brass);
  collider(p, 0.04, -0.76, 0.8, 0.68);
}

function graph(k) {
  const { station, node, box, orb, link, motion, animate, person, collider, artwork, light } = k;
  const violet = 0xb68aff;
  const p = station('llamaindex_graph', 'LLAMAINDEX · GRAPH LOOM', 9.4, -15.4, -PI/2, 2.42, 1.32, 0.91, violet, ink);
  artwork(p, 0, 0.921, 0, 2.31, 1.23, (ctx, w, h) => {
    ctx.fillStyle = '#142038';
    ctx.fillRect(0, 0, w, h);
    ctx.font = 'bold 19px monospace';
    const cols = ['ID', 'SUBJECT', 'RELATION', 'OBJECT', 'SCORE'];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) {
      const x = i*w/5, y = j*h/10;
      ctx.strokeStyle = '#456183';
      ctx.strokeRect(x, y, w/5, h/10);
      ctx.fillStyle = j ? '#92c7d4' : '#bc95ff';
      ctx.fillText(j ? ['0'+j, 'node_'+j, 'links_to', 'node_'+(j+1), (0.99-j/100).toFixed(2)][i] : cols[i], x+12, y+26);
    }
  }).rotation.x = -PI/2;
  const graph = motion(node(p, 0, 1.68, 0));
  const nodes = [
    [-0.93, -0.24, 0.04], [-0.62, 0.27, -0.18], [-0.47, -0.32, 0.21],
    [-0.16, 0.09, 0.08], [0.08, 0.53, -0.12], [0.23, -0.39, -0.19],
    [0.36, 0.18, 0.27], [0.82, -0.22, 0.19], [0.93, 0.39, -0.1], [0, -0.17, -0.37]
  ].map(v => new THREE.Vector3(...v));
  nodes.forEach(({ x, y, z }, i) => {
    orb(graph, i%2 ? cyan : violet, x, y, z, i === 3 ? 0.105 : 0.067, 'lit');
    k.glow(graph, i%2 ? cyan : violet, x, y, z, 0.43, 0.48);
  });
  const wires = [[0,1],[0,2],[1,3],[1,4],[2,3],[2,5],[3,4],[3,6],[4,6],[4,8],[5,6],[5,7],[6,7],[6,8],[7,8],[3,9],[9,5]];
  wires.forEach(([a, b], i) => {
    link(graph, i%2 ? 0x8070ce : 0x4eaabf, nodes[a], nodes[b], 0.009, 'lit');
    if (!(i%2)) {
      const pulse = motion(orb(graph, 0xfdf7ff, 0, 0, 0, 0.024, 'lit'));
      animate(t => pulse.position.lerpVectors(nodes[a], nodes[b], (0.78*t+i*0.23)%1));
    }
  });
  animate(t => {
    graph.position.y = 1.68+0.06*Math.sin(t*1.66);
    graph.rotation.y = 0.21*Math.sin(t*0.78);
  });
  light(p, 0x826bff, 0, 1.43, 0.08, 1.5, 2.4);
  person(p, 'standing_wire', undefined, 1.45, -0.138, -1.29, 0x7455a9, cyan);
  collider(p, 1.45, -0.138, 0.65, 0.84);
}

function servers(k) {
  const { station, node, box, drum, ring, sign, motion, animate } = k;
  const p = station('inference_rack', 'INFERENCE · TELEMETRY', 8.4, -18.1, 0, 3.36, 1.14, 0.79, cyan, 0x3a4656, 1.56);
  const violet = 0xbd91ff;
  const strip = readout(k, p, 0, 2.515, 0.33, 3.12, 0.25);
  const labels = {
    normal: [cyan, 'UNSLOTH · vLLM · SERVING READY'],
    lora: [violet, 'CPT → SFT → SimPO · QLoRA ADAPTER LOADED'],
    rag: [cyan, 'DYNAMIC FACTS → RETRIEVAL / GRAPH LOOM'],
    broken_mask: [amber, '⚠ BROKEN RESPONSE MASK · 0 SUPERVISED TOKENS']
  };
  const bars = lightBlocks(k, p, 28, 0xffffff);
  const leds = lightBlocks(k, p, 39, 0xffffff);
  const blue = new THREE.Color(cyan), purple = new THREE.Color(violet);
  const gold = new THREE.Color(amber), green = new THREE.Color(0x6dffa8);
  let mode, speed, index = 0;
  function setFinetuneMode(next) {
    if (!Object.hasOwn(labels, next) || mode === next) return;
    mode = next;
    strip(...labels[mode]);
    speed = mode === 'broken_mask' ? 2.5 : mode === 'lora' ? 1.25 : 1;
    for (let i = 0; i < 28; i++) {
      const accent = mode === 'lora' ? (i%3 ? purple : blue)
        : mode === 'broken_mask' || (mode === 'normal' && !(i%4)) ? gold : blue;
      bars.mesh.setColorAt(i, accent);
    }
    bars.mesh.instanceColor.needsUpdate = true;
  }
  for (const side of [-1, 1]) {
    const rack = node(p, side*1.248, 0.79, -0.05);
    box(rack, ink, 0, 0.785, 0, 0.693, 1.57, 0.79, 'alloy');
    for (const x of [-0.324, 0.324]) box(rack, steel, x, 0.787, 0.41, 0.024, 1.53, 0.03, 'alloy');
    for (let j = 0; j < 7; j++) {
      const y = 0.105+j*0.124;
      if (side < 0 && j === 6) continue; // Adapter bay.
      box(rack, 0x34404b, 0, y, 0.412, 0.594, 0.109, 0.039);
      for (let n = 0; n < 9; n++) box(rack, ink, -0.26+n*0.036, y, 0.435, 0.018, 0.071, 0.01);
      for (let n = 0; n < 3; n++) {
        leds.place(index++, rack.position.x+0.128+n*0.061, y+0.79, 0.387, 0.031, 0.023, 0.01);
      }
    }
    ring(rack, steel, 0, 1.206, 0.432, 0.262, 0.023, 'alloy');
    ring(rack, cyan, 0, 1.206, 0.443, 0.238, 0.007, 'lit');
    const fan = motion(node(rack, 0, 1.206, 0.43));
    drum(fan, brass, 0, 0, 0, 0.06, 0.08, 'alloy').rotation.x = PI/2;
    for (let j = 0; j < 7; j++) {
      const blade = node(fan);
      blade.rotation.z = TAU*j/7;
      box(blade, steel, 0, 0.134, 0, 0.066, 0.18, 0.021, 'alloy').rotation.z = 0.31;
    }
    animate((t, dt) => { fan.rotation.z += side*dt*7.5*speed; });
  }
  const bay = node(p, -1.248, 1.639, 0.36);
  box(bay, 0x080d18, 0, 0, 0, 0.61, 0.129, 0.048);
  const adapter = motion(node(bay, 0, 0, 0.21));
  box(adapter, 0x453a6e, 0, 0, -0.101, 0.547, 0.097, 0.222, 'alloy');
  box(adapter, violet, 0, 0, 0.012, 0.49, 0.08, 0.012, 'lit');
  sign(adapter, ['LoRA'], 0, 0, 0.021, 0.236, 0.08, cyan);
  for (const s of [-1, 1]) {
    box(adapter, cyan, s*0.166, 0.051, -0.1, 0.029, 0.007, 0.206, 'lit');
    box(adapter, brass, s*0.215, -0.019, 0.051, 0.02, 0.023, 0.08, 'alloy');
  }
  box(adapter, brass, 0, -0.046, 0.09, 0.451, 0.026, 0.026, 'alloy');
  const core = k.glow(adapter, violet, 0, 0, 0.037, 0.46, 0.26);
  box(p, steel, 0, 1.065, -0.15, 0.14, 0.55, 0.14, 'alloy');
  box(p, ink, 0, 1.544, -0.08, 1.73, 0.93, 0.1);
  sign(p, ['SIZE → SERVE → VERIFY → TUNE', 'Inference God Mode · Fine-Tuning · Quant_AgentTools'],
    0, 1.751, -0.026, 1.65, 0.384, cyan);
  setFinetuneMode('normal');
  const ledColor = new THREE.Color();
  animate((t, dt) => {
    const loaded = mode === 'lora', broken = mode === 'broken_mask';
    adapter.position.z = THREE.MathUtils.damp(adapter.position.z, loaded ? 0.025 : 0.21, 8, dt);
    core.material.opacity = loaded ? 0.43+0.11*Math.sin(5*t) : 0.15;
    const warning = Math.sin(17*t) > -0.3 ? 1 : 0.09;
    for (let i = 0; i < index; i++) {
      const level = broken ? warning : Math.sin(t*(5+i%4)+i*15) > -0.36 ? 1 : 0.13;
      leds.mesh.setColorAt(i, ledColor.copy(broken || !(i%3) ? gold : green).multiplyScalar(level));
    }
    leds.mesh.instanceColor.needsUpdate = true;
    const wave = (t*20)%42-7;
    for (let i = 0; i < 28; i++) {
      const height = broken ? 0.007 : loaded ? 0.304+0.062*Math.sin(5*t-i*0.55)
        : mode === 'rag' ? 0.026+0.338*Math.exp(-0.076*(i-wave)**2)
        : 0.18+0.104*Math.sin(2*t+i*0.59)+0.053*Math.sin(4*t+i*5);
      bars.place(i, i*0.055-0.742, 1.14+height/2, -0.023, 0.037, height, 0.01);
    }
    bars.mesh.instanceMatrix.needsUpdate = true;
  });
  box(p, ink, 0, 0.822, 0.337, 1.18, 0.064, 0.31);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++)
    box(p, steel, 0.08*i-0.52, 0.86, 0.26+0.08*j, 0.068, 0.015, 0.06);
  return { setFinetuneMode, getFinetuneState: () => ({ mode }) };
}

function conveyor(k) {
  const { station, node, box, drum, sign, motion, animate, glow } = k;
  const mint = 0x51ffad, red = 0xff514a;
  const p = station('anybench_docker', '5 VERIFIED · ANYBENCH', 3.4, -17.8, 0, 3.14, 1.28, 0.92, mint, ink);
  for (let i = 0; i < 26; i++) {
    drum(p, steel, i*0.112-1.4, 1.012, 0, 0.052, 0.85, 'alloy').rotation.x = PI/2;
  }
  for (const s of [-1, 1]) {
    box(p, 0x37495d, 0, 1, s*0.449, 3.03, 0.14, 0.072, 'alloy');
    box(p, cyan, 0, 1.033, s*0.491, 2.91, 0.017, 0.01, 'lit');
    box(p, steel, 0, 1.485, s*0.389, s > 0 ? 0.064 : 0.315, 0.84, 0.145, 'alloy');
  }
  const scanner = motion(box(p, mint, 0, 1.485, 0.389, 0.033, 0.84, 0.158, 'lit'));
  scanner.material = scanner.material.clone();
  box(p, ink, 0, 1.93, 0, 0.39, 0.17, 0.93);
  box(p, mint, 0, 1.837, 0, 0.18, 0.022, 0.74, 'lit');
  const beam = glow(p, mint, 0, 1.71, 0, 0.92);
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.76),
    new THREE.MeshBasicMaterial({ color: mint, transparent: true, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
  k.put(p, curtain, 0, 1.447, 0).rotation.y = PI/2-0.34;
  box(p, brass, 0, 2.09, -0.04, 0.084, 0.18, 0.06, 'alloy');
  sign(p, ['5 VERIFIED · ANYBENCH'], 0, 2.315, 0, 1.84, 0.28, mint);
  const receipt = readout(k, p, -0.871, 1.91, 0.465, 1.29, 0.284);
  box(p, brass, -0.203, 1.91, 0.389, 0.16, 0.055, 0.044, 'alloy');
  const tasks = [
    { id: 0, name: 'humanize #142', repo: 'humanize', ok: true, parent: 'FAIL (pytest 1 failed)', fix: 'PASS (historical fix verified)', candidate: 'PASS · 1,840 tokens', summary: 'Candidate patch matched historical test behavior inside Docker.' },
    { id: 1, name: 'boltons #89', repo: 'boltons', ok: true, parent: 'FAIL (AssertionError)', fix: 'PASS (historical fix verified)', candidate: 'PASS · 2,410 tokens', summary: 'Verified edge-case fix across isolated container run.' },
    { id: 2, name: 'humanize #211', repo: 'humanize', ok: false, parent: 'FAIL (pytest 2 failed)', fix: 'PASS (historical fix verified)', candidate: 'TIMEOUT · token budget exhausted', summary: 'Candidate entered a refactor loop and hit the token cap before completing.' },
    { id: 3, name: 'boltons #104', repo: 'boltons', ok: true, parent: 'FAIL (TypeError)', fix: 'PASS (historical fix verified)', candidate: 'PASS · 1,960 tokens', summary: 'Clean minimal diff passed full regression suite.' },
    { id: 4, name: 'humanize #248', repo: 'humanize', ok: false, parent: 'FAIL (ValueError)', fix: 'PASS (historical fix verified)', candidate: 'TIMEOUT · token budget exhausted', summary: 'Plausible partial patch stopped mid-edit when token budget ran dry.' },
  ];
  const status = (text, color) => sign(p, [text], 0, 0, 0, 0.652, 0.14, color).removeFromParent();
  const pass = status('PASS · VERIFIED', mint), budget = status('TOKEN BUDGET', amber);
  const fail = sign(p, ['PARENT FAIL'], 0, 1.69, 0.478, 0.475, 0.128, red, '#500e15');
  const flash = glow(p, red, 0, 1.42, 0.489, 0.74);
  const crates = [];
  for (let i = 0; i < 4; i++) {
    const cargo = motion(node(p));
    box(cargo, 0x1569c9, 0, 0.218, 0, 0.538, 0.435, 0.475, 'alloy');
    for (let j = 0; j < 7; j++) box(cargo, 0x378cf3, j*0.076-0.228, 0.218, 0, 0.03, 0.41, 0.5);
    const trim = motion(box(cargo, cyan, 0, 0.41, 0, 0.56, 0.028, 0.51, 'lit'));
    trim.material = trim.material.clone();
    const sill = motion(box(cargo, cyan, 0, 0.023, 0, 0.56, 0.018, 0.51, 'lit'));
    sill.material = trim.material;
    sign(cargo, ['DOCKER'], 0, 0.218, 0.252, 0.41, 0.137, cyan);
    const badge = k.put(cargo, pass.clone(), 0, 0.561, 0.27);
    crates.push({ cargo, trim, badge });
  }
  // Four physical pallets carry a repeating five-task queue. Number each
  // crossing in pallet pitches so the ticker and the exiting crate agree.
  let lastReceipt, pinnedTask = -1, pinTimer = 0;
  function triggerAnyBenchTask(index = 0) {
    const idx = ((index % tasks.length) + tasks.length) % tasks.length;
    pinnedTask = idx;
    pinTimer = 5.5;
    const item = tasks[idx];
    receipt(item.ok ? mint : amber, item.name + ' · ' + (item.ok ? 'PASS' : 'BUDGET'), item.candidate);
    return item;
  }
  animate((t, dt) => {
    const travel = 0.4+t*0.74, exit = Math.floor(travel-0.32);
    const offset = Math.abs(travel-Math.round(travel));
    const pulse = Math.max(0, 1-offset/0.36);
    curtain.material.opacity = 0.14+pulse*0.68;
    beam.material.opacity = 0.24+pulse*0.62;
    fail.visible = flash.visible = offset < 0.32;
    scanner.material.color.set(fail.visible ? red : mint);
    flash.material.opacity = 0.38+0.43*pulse;
    if (pinTimer > 0) {
      pinTimer = Math.max(0, pinTimer - dt);
      if (pinTimer === 0) pinnedTask = -1;
    } else if (exit !== lastReceipt) {
      lastReceipt = exit;
      const item = tasks[(exit+5)%5];
      receipt(item.ok ? mint : amber, item.name+' · '+(item.ok ? 'PASS' : 'BUDGET'), '5 VERIFIED · 3 PASS · 2 TIMEOUT');
    }
    for (let i = 0; i < crates.length; i++) {
      const { cargo, trim, badge } = crates[i];
      const crossing = Math.floor((travel+i)/4)*4+2-i;
      const phase = travel-crossing, f = 0.5+phase/4;
      const ok = (pinnedTask >= 0 ? tasks[pinnedTask] : tasks[(crossing+5)%5]).ok;
      const x = 0.76*phase;
      cargo.position.set(x, 1.065, 0);
      cargo.scale.setScalar(Math.min(1, f*10, (1-f)*10));
      badge.visible = phase >= 0.32;
      badge.material = ok ? pass.material : budget.material;
      trim.material.color.set(phase < -0.32 ? cyan : phase < 0.32 ? red : ok ? mint : amber);
    }
  });
  return { triggerAnyBenchTask, getAnyBenchTasks: () => tasks };
}

export function buildMainProjectsRoom() {
  const kit = createRoomKit('main_room', MAIN_ROOM_EXHIBITS);
  const { setVllmMode, getVllmState } = railway(kit);
  drafting(kit);
  journal(kit);
  graph(kit);
  const { setFinetuneMode, getFinetuneState } = servers(kit);
  const { triggerAnyBenchTask, getAnyBenchTasks } = conveyor(kit);
  return {
    ...kit.finish(),
    setVllmMode, getVllmState,
    setFinetuneMode, getFinetuneState,
    triggerAnyBenchTask, getAnyBenchTasks,
  };
}
