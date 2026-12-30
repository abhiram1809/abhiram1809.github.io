import * as T from '../vendor/three.module.min.js';

const { clamp, damp, lerp, smoothstep } = T.MathUtils;
const box = new T.BoxGeometry();
const disk = new T.CylinderGeometry(1, 1, 1, 24);
const oval = new T.SphereGeometry(1, 16, 10);
const back = new T.Vector3(0, 0, 1);

function material(color, roughness = 0.78, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}

function group(parent, name, x = 0, y = 0, z = 0) {
  const node = new T.Group();
  node.name = name;
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}

function mesh(parent, geometry, mat, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const part = new T.Mesh(geometry, mat);
  part.position.set(x, y, z);
  part.scale.set(w, h, d);
  part.frustumCulled = false;
  parent.add(part);
  return part;
}

// Model dimensions are in millimetres. Each cross section is [distance along
// -Z, half width, half height, horizontal offset, vertical offset].
function loft(sections, segments = 20, exponent = 1, sculpt = null) {
  const vertices = [], indices = [];
  const rounded = n => Math.sign(n) * Math.pow(Math.abs(n), exponent);
  const point = new T.Vector3();
  sections.forEach(([s, w, h, x = 0, y = 0], row) => {
    for (let i = 0; i < segments; i++) {
      const a = i * 2 * Math.PI / segments;
      point.set(x + w * rounded(Math.cos(a)), y + h * rounded(Math.sin(a)), -s);
      sculpt?.(point, s, Math.sin(a), row);
      vertices.push(point.x, point.y, point.z);
      if (!row) continue;
      const j = row * segments + i, k = row * segments + (i + 1) % segments;
      indices.push(j - segments, j, k, j - segments, k, k - segments);
    }
  });
  const end = (sections.length - 1) * segments;
  for (let j = 1; j < segments - 1; j++) {
    indices.push(0, j, j + 1, end, end + j + 1, end + j);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildWatch(arm, mats) {
  const watch = group(arm, 'Wristwatch', 0, 0, 64);
  mesh(watch, loft([[-13, 37, 27], [-11, 39, 29], [11, 38, 28], [13, 36, 26]], 28, 0.82), mats.leather);
  for (const side of [-1, 1]) {
    mesh(watch, box, mats.brass, side * 18, 26, 0, 6, 5, 24).rotation.z = -side * 0.28;
    mesh(watch, box, mats.leather, side * 21, 25.5, 0, 7, 4, 18).rotation.z = -side * 0.28;
  }
  mesh(watch, disk, mats.brass, 0, 30, 0, 20, 7, 20);
  mesh(watch, disk, mats.ink, 0, 33.6, 0, 17.8, 1, 17.8);
  mesh(watch, disk, mats.ivory, 0, 34.1, 0, 16.6, 0.65, 16.6);
  mesh(watch, disk, mats.brass, 0, 30, -20.5, 2.8, 3.5, 2.8).rotation.x = Math.PI / 2;
  const ticks = new T.InstancedMesh(box, mats.ink, 12);
  ticks.frustumCulled = false;
  for (let i = 0; i < 12; i++) {
    const mark = new T.Matrix4().makeRotationY(i * Math.PI / 6);
    mark.multiply(new T.Matrix4().makeTranslation(0, 34.55, -14));
    mark.scale(new T.Vector3(i % 3 ? 0.8 : 1.6, 0.3, i % 3 ? 2 : 3.6));
    ticks.setMatrixAt(i, mark);
  }
  watch.add(ticks);
  for (const [angle, length, width] of [[1.04, 8, 1.8], [-1.05, 12, 1.2]]) {
    mesh(watch, box, mats.ink, -Math.sin(angle) * length / 2, 35,
      -Math.cos(angle) * length / 2, width, 0.5, length).rotation.y = angle;
  }
  mesh(watch, disk, mats.brass, 0, 35.4, 0, 1.7, 1, 1.7);
  return watch;
}

function buildSleeve(arm, side, mats) {
  mesh(arm, loft([
    [-780, 83, 76], [-340, 73, 68], [-215, 66, 59], [-192, 61, 54],
    [-179, 63, 56], [-163, 56, 49], [-140, 54, 47],
  ]), mats.sleeve);
  mesh(arm, loft([
    [-166, 55, 47], [-162, 60, 53], [-155, 60, 53], [-138, 56, 50],
    [-125, 55, 48], [-120, 52, 45], [-119, 44, 36],
  ], 24, 0.9), mats.cuff);
  mesh(arm, loft([[-130, 55.8, 49.4], [-128, 55.6, 49.2]], 24, 0.9), mats.seam);
  mesh(arm, box, mats.seam, -side * 12, 50, 144, 1.5, 1.5, 32).rotation.x = -0.13;
  mesh(arm, disk, mats.brass, 0, 52, 145, 5.4, 3, 5.4).rotation.x = -0.13;
  mesh(arm, disk, mats.ink, 0, 53.5, 145, 2.5, 0.4, 2.5).rotation.x = -0.13;
}

function buildWraps(hand, arm, thumb, side, mats) {
  const cuff = group(arm, 'Wrist wrap');
  const knuckles = group(hand, 'Hand wrap');
  cuff.visible = knuckles.visible = false;

  // Raise the leading edge of each turn of tape. The extra section value
  // skews the overlap diagonally across the back of the hand.
  function tape(parent, sections) {
    const rows = [], colors = [], segments = 32;
    const edge = new T.Color(0x6e1820);
    for (const [s, w, h, y = 0, slope = 0] of sections) {
      const turn = (offset, thickness, color) => {
        rows.push([s + offset, w + thickness, h + thickness, 0, y, slope]);
        for (let i = 0; i < segments; i++) colors.push(color.r, color.g, color.b);
      };
      if (slope) {
        turn(-1.6, 0, mats.wrap.color);
        turn(-0.5, 0, edge);
        turn(0, 1.1, edge);
      }
      turn(slope ? 1.1 : 0, slope ? 1 : 0, mats.wrap.color);
    }
    const geometry = loft(rows, segments, 0.68, (p, s, normalY, row) => {
      p.z += side * p.x * rows[row][5];
      // Follow the same receding knuckle line as the underlying palm.
      p.z += 0.005 * (side * p.x + 7) ** 2 * smoothstep(s, 64, 110);
    });
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    mesh(parent, geometry, mats.tape);
  }

  tape(cuff, [
    [-96, 42, 33], [-93, 44, 35], [-79, 41, 32, 0, 0.06],
    [-56, 38, 28], [-39, 36, 26, 0, 0.09], [-20, 35, 25, 0, 0.12], [2, 34, 24],
  ]);
  mesh(cuff, loft([
    [-78, 41, 32], [-76, 43, 34], [-49, 40, 30], [-47, 37, 27],
  ], 32, 0.68), mats.velcro);
  const tab = group(cuff, 'Woven tab', 0, 32.5, 63);
  tab.rotation.x = -0.14;
  mesh(tab, box, mats.ivory, 0, 0, 0, 23, 1.6, 16);
  for (const x of [-5, 0, 5]) {
    mesh(tab, box, mats.wrap, x, 1, 0, 3, 0.7, 10).rotation.y = 0.36;
  }

  tape(knuckles, [
    [-4, 33, 23], [4, 35, 25], [19, 40, 26, -1, 0.17],
    [40, 45, 26, -2, 0.24], [62, 44, 24, -3, -0.12],
    [81, 44, 24, -4, 0.11], [94, 43, 22, -5, 0.14],
    [102, 41, 19, -7, 0.09], [108, 36, 15, -9], [110, 29, 10, -10], [111, 9, 4, -10],
  ]);
  const loop = group(thumb.base, 'Thumb wrap');
  loop.visible = false;
  tape(loop, [[0, 16, 16], [18, 16, 16, 0, 0.17], [30, 15, 15], [32, 14, 14]]);
  return { cuff, knuckles, loop };
}

// A single closed surface spans all three bones. Blend only around each
// joint so the shaft stays firm and the skin stretches over the bend.
function digit(hand, name, mat, nailMat, origin, lengths, radius, thumb = false) {
  const [a, b, c] = lengths, joint = a + b, tip = joint + c, r = radius;
  const sections = [
    [-r, 0.15], [-0.72 * r, 0.78], [0, 1.08], [r * 0.65, 1.04],
    [a * 0.52, 0.96], [a - 6, 0.95], [a - 3, 0.99], [a, 1], [a + 3, 0.97],
    [a + 6, 0.91], [joint - 6, 0.86], [joint - 3, 0.89], [joint, 0.9],
    [joint + 3, 0.87], [joint + 6, 0.82], [tip - 3, 0.81], [tip, 0.76],
    [tip + r * 0.34, 0.61], [tip + r * 0.55, 0.36], [tip + r * 0.62, 0.08],
  ];
  const geo = loft(sections.map(([s, k]) => [s, k * r, k * r * 0.95, 0,
    s > joint + 3 ? -0.6 : 0]), 12, 0.86);
  const weights = [], indices = [];
  const positions = geo.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const s = -positions.getZ(i);
    const middle = smoothstep(s, a - 7, a + 7);
    const distal = smoothstep(s, joint - 6, joint + 6);
    indices.push(0, 1, 2, 0);
    weights.push(1 - middle, middle - distal, distal, 0);
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(geo, mat);
  skin.name = name;
  skin.frustumCulled = false;
  const base = new T.Bone(), middle = new T.Bone(), end = new T.Bone();
  middle.position.z = -a;
  end.position.z = -b;
  skin.add(base);
  base.add(middle);
  middle.add(end);
  skin.bind(new T.Skeleton([base, middle, end]));
  skin.position.set(...origin);
  hand.add(skin);
  const nail = mesh(end, oval, nailMat, 0, r * 0.55, -c + 4, r * 0.55, r * 0.25, thumb ? 8.6 : 6.8);
  nail.rotation.x = -0.08;
  return { base, middle, end };
}

function buildArm(parent, side, mats) {
  const wrist = group(parent, side < 0 ? 'Left wrist' : 'Right wrist');
  wrist.scale.setScalar(0.001);
  const arm = group(wrist, 'Forearm');
  buildSleeve(arm, side, mats);
  const watch = side < 0 ? buildWatch(arm, mats) : null;
  const hand = group(wrist, 'Hand');
  // Local +Y is the back of the hand, -Z runs along the fingers.
  const specs = [
    ['Index', 29, 85, [37, 23, 16], 9.8, 0.085, 1.217],
    ['Middle', 9.5, 90, [41, 27, 17], 10, 0.019, 1.313],
    ['Ring', -9.5, 87, [39, 25, 17], 9.4, -0.039, 1.3],
    ['Little', -27, 80, [31, 18, 14], 8.3, -0.11, 1.31],
  ];
  const palm = loft([
    [-159, 51, 44], [-130, 47, 39], [-95, 40, 31], [-69, 35.5, 25.5],
    [-46, 32, 22], [-25, 30, 21], [-16, 31, 21.5], [-8, 30, 20],
    [0, 29.5, 19.5], [8, 31, 20], [15, 33, 20],
    [26, 37, 19, -side * 1.5], [39, 39, 17.5, -side * 2], [51, 39, 16],
    [64, 39, 15], [75, 39.5, 14], [83, 39, 13.5], [89, 37, 11], [96, 34, 6], [99, 29, 2],
  ], 48, 0.7, (p, s, normalY) => {
    const x = -side * p.x;
    const mound = (u, width) => Math.exp(-((u / width) ** 2));
    // Cup the palm between the two heel pads and shape the thumb mound.
    if (normalY < 0) {
      const thenar = 9 * mound(x - 23, 15) * mound(s - 36, 27);
      const outer = 5 * mound(x + 24, 13) * mound(s - 45, 30);
      p.y += (thenar + outer - 4 * mound(x, 16) * mound(s - 53, 22)) * normalY;
    } else {
      for (const [, center, depth] of specs) {
        p.y += normalY * mound(x - center, 6) * (3 * mound(s - depth, 9) + 1.1 * mound(s - 63, 23));
      }
    }
    // The knuckle line slopes back towards the little finger.
    p.z += (0.007 * (x - 7) ** 2) * smoothstep(s, 60, 99);
  });
  // Both bones pivot at the wrist. The overlapping weights keep the heel
  // of the palm connected to the forearm even at full extension.
  const weights = [], indices = [];
  const positions = palm.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const blend = smoothstep(-positions.getZ(i), -26, 25);
    indices.push(0, 1, 0, 0);
    weights.push(1 - blend, blend, 0, 0);
  }
  palm.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
  palm.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(palm, mats.skin);
  const forearmBone = new T.Bone(), palmBone = new T.Bone();
  skin.frustumCulled = false;
  skin.add(forearmBone, palmBone);
  skin.bind(new T.Skeleton([forearmBone, palmBone]));
  wrist.add(skin);

  const fingers = specs.map(([name, x, depth, lengths, radius, fan, pinch]) => ({
    ...digit(hand, name, mats.skin, mats.nail, [-side * x, 0, -depth], lengths, radius),
    fan, pinch,
  }));
  const thumb = digit(hand, 'Thumb', mats.skin, mats.nail, [-side * 22, -6, -26], [34, 28, 22], 13, true);
  const wraps = buildWraps(hand, arm, thumb, side, mats);

  function showWraps(visible) {
    wraps.cuff.visible = wraps.knuckles.visible = wraps.loop.visible = visible;
    if (watch) watch.visible = !visible;
  }

  function pose(curl, spread, opposition, point, pinch) {
    forearmBone.quaternion.copy(arm.quaternion);
    palmBone.quaternion.copy(hand.quaternion);
    if (wraps.knuckles.visible) {
      // Fold all four fingertips into the palm and tuck the thumb outside them.
      fingers.forEach((finger, i) => {
        finger.base.rotation.set(-curl * (1.4 + 0.04 * i), 0, 0, 'YXZ');
        finger.middle.rotation.x = -1.66 * curl;
        finger.end.rotation.x = -1.22 * curl;
      });
      thumb.base.rotation.set(-1.13 * opposition, side * 0.73, side * 1.67, 'YXZ');
      thumb.middle.rotation.x = -0.76 * opposition;
      thumb.end.rotation.set(-0.52 * opposition, 0, side * 0.48);
      return;
    }
    fingers.forEach((finger, i) => {
      const flex = curl * (0.82 + 0.115 * i) * (i === 0 ? 1 - point : 1);
      finger.base.rotation.set(-lerp(1.05 * flex, finger.pinch, pinch),
        side * finger.fan * (1 + 1.36 * spread) * (1 - pinch), 0, 'YXZ');
      finger.middle.rotation.x = -lerp(1.42 * flex, i < 2 ? 0.56 : 1.14, pinch);
      finger.end.rotation.x = -lerp(0.82 * flex, i < 2 ? 0.26 : 0.78, pinch);
    });
    thumb.base.rotation.set(
      -lerp(0.12 + 0.76 * opposition, 0.05, pinch),
      side * lerp(0.75 + spread * 0.24 - opposition * 0.45, 0.914, pinch),
      side * lerp(0.68 + 0.84 * opposition, 0.32, pinch), 'YXZ');
    thumb.middle.rotation.x = -lerp(0.12 + 0.86 * opposition, 1.1, pinch);
    thumb.end.rotation.set(-lerp(0.09 + 0.65 * opposition, 0.7, pinch), 0,
      side * lerp(0.48, 2.1, pinch));
  }
  return { wrist, arm, hand, side, pose, showWraps };
}

function buildHeldCard(parent, mats) {
  const card = group(parent, 'Employee ID');
  card.visible = false;
  const model = group(card, 'Badge');
  model.scale.setScalar(0.001);
  const backing = material(0xf0f4f7, 0.36);
  const clip = material(0xd49a4d, 0.34, 0.54);
  const ribbon = material(0x39646c);
  // Keep the printed face legible under the hall's moving lights and ACES.
  const print = new T.MeshBasicMaterial({ toneMapped: false });
  const outline = new T.Shape();
  outline.moveTo(-76, -124);
  outline.lineTo(76, -124);
  outline.quadraticCurveTo(84, -124, 84, -116);
  outline.lineTo(84, 116);
  outline.quadraticCurveTo(84, 124, 76, 124);
  outline.lineTo(-76, 124);
  outline.quadraticCurveTo(-84, 124, -84, 116);
  outline.lineTo(-84, -116);
  outline.quadraticCurveTo(-84, -124, -76, -124);
  mesh(model, new T.ExtrudeGeometry(outline, {
    depth: 6, bevelSize: 1, bevelThickness: 1, bevelSegments: 2, curveSegments: 5,
  }), backing, 0, 0, -3);
  mesh(model, new T.PlaneGeometry(160, 240), print, 0, 0, 4.6);
  mesh(model, box, clip, 0, 131, 0, 32, 19, 13);
  mesh(model, box, clip, 0, 119, 6, 16, 15, 3);
  mesh(model, disk, mats.ink, 0, 131, 7, 4, 2, 4).rotation.x = Math.PI / 2;
  mesh(model, disk, clip, 0, 131, 8, 2.6, 1, 2.6).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    const strap = group(model, 'Lanyard', s * 15, 164, -6);
    strap.rotation.set(-0.22, 0, -s * 0.32);
    mesh(strap, box, ribbon, 0, 0, 0, 14, 58, 4);
    mesh(strap, box, clip, 0, 28, 0, 14.5, 3, 4.5);
  }

  function applyCard(data, texture) {
    const age = clamp(Number(data?.age || 0), 0, 1);
    backing.color.setHex(age >= 0.9 ? 0xb8a88a : age >= 0.5 ? 0xc8bca2 : age ? 0xdad2be : 0xf0f4f7);
    backing.roughness = 0.36 + age * 0.45;
    clip.color.setHex(age > 0.5 ? 0x8a7548 : 0xd49a4d);
    ribbon.color.set(data?.accentColor ?? 0x39646c);
    if (age) ribbon.color.lerp(new T.Color(0x6e6252), 0.35 + age * 0.35);
    print.map = texture;
    print.needsUpdate = true;
  }
  return { card, applyCard };
}

function buildFeet(mats) {
  const feet = new T.Group();
  feet.name = 'Walking feet';
  const sole = loft([
    [-76, 21, 9], [-66, 45, 12], [-36, 57, 12], [20, 57, 12],
    [103, 65, 12], [151, 60, 12], [182, 43, 10, 0, 3], [195, 14, 6, 0, 8],
  ], 20, 0.48);
  const upper = loft([
    [-69, 26, 28, 0, 62], [-57, 48, 46, 0, 63], [-21, 54, 56, 0, 68],
    [23, 55, 55, 0, 69], [55, 56, 47, 0, 62], [91, 60, 36, 0, 52],
    [125, 61, 30, 0, 46], [160, 54, 27, 0, 44], [181, 39, 20, 0, 42], [191, 13, 9, 0, 37],
  ], 20, 0.77);
  // Continue the trouser legs back out of the downward camera view.
  const trouser = loft([
    [-1180, 115, 138, 0, -560], [-920, 102, 120, 0, -330],
    [-630, 88, 102, 0, -220], [-475, 80, 86, 0, -145],
    [-310, 74, 77, 0, -74], [-182, 60, 66, 0, -5],
    [-149, 64, 68], [-117, 56, 62], [-85, 52, 54]]);
  const hem = loft([[-147, 62, 68], [-143, 65, 70], [-108, 62, 66], [-104, 57, 62]]);
  const legs = [-1, 1].map(side => {
    const foot = group(feet, side < 0 ? 'Left foot' : 'Right foot', side * 0.112, 0, 0);
    const shoe = group(foot, 'Shoe');
    shoe.scale.setScalar(0.001);
    mesh(shoe, sole, mats.sole, 0, 12, 0);
    mesh(shoe, upper, mats.ink);
    mesh(shoe, oval, mats.leather, 0, 90, -66, 40, 11, 51).rotation.x = -0.57;
    for (let i = 0; i < 3; i++) {
      mesh(shoe, box, mats.seam, 0, 116 - 10 * i, -47 - 15 * i, 63, 5, 6).rotation.z = side * 0.055;
    }
    const leg = group(foot, 'Trouser cuff');
    leg.scale.setScalar(0.001);
    mesh(leg, trouser, mats.pants).rotation.x = -Math.PI / 2;
    mesh(leg, hem, mats.hem).rotation.x = -Math.PI / 2;
    return { side, foot, leg, shoe };
  });

  function stride(cameraPos, yaw, phase, blend, travel) {
    feet.visible = !travel;
    if (cameraPos) feet.position.set(cameraPos.x, 0, cameraPos.z);
    feet.rotation.y = yaw;
    // At each multiple of stepLen one shoe plants as the other toes off.
    for (const { side, foot, leg, shoe } of legs) {
      const advance = -side * Math.cos(phase);
      const swing = Math.max(0, side * Math.sin(phase));
      foot.position.z = -0.046 - advance * 0.184 * blend;
      foot.position.y = swing * 0.068 * blend;
      foot.rotation.y = -side * 0.09;
      shoe.rotation.x = advance * swing * 0.39 * blend;
      leg.rotation.x = advance * 0.16 * blend;
    }
  }
  return { feet, stride };
}

export function createFirstPersonRig() {
  const mats = {
    skin: material(0xb97550, 0.72),
    nail: material(0xd69878, 0.51),
    sleeve: material(0x294049),
    cuff: material(0x39646c),
    wrap: material(0x9c232c, 0.94),
    tape: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }),
    velcro: material(0x22242a, 0.9),
    seam: material(0x678086),
    brass: material(0xd49a4d, 0.36, 0.54),
    leather: material(0x402b24, 0.64),
    ink: material(0x241e23),
    ivory: material(0xf4ead4, 0.46),
    pants: material(0x293343),
    hem: material(0x354255),
    sole: material(0xc9ae87),
  };
  const viewGroup = new T.Group();
  const fill = new T.PointLight(0xffebd6, 0.32, 1.2);
  fill.position.set(0.04, 0.16, -0.12);
  fill.visible = false;
  viewGroup.add(fill);
  const arms = [-1, 1].map(side => {
    const armRig = buildArm(viewGroup, side, mats);
    armRig.wrist.visible = false;
    return armRig;
  });
  const { card, applyCard } = buildHeldCard(viewGroup, mats);
  const { feet, stride } = buildFeet(mats);

  let walkBlend = 0, lookX = 0, lookY = 0;
  let prevYaw, prevPitch, gesture = null;
  let nextPunchSide = -1;
  let cardState = 'idle', cardT = 0, swapT = 0, onCardReturned = null;
  const target = new T.Vector3(), rotation = new T.Quaternion();
  const angles = new T.Euler(), elbow = new T.Vector3();

  function triggerDoorAction({ action = 'push', handSide = 'right', targetLocal, swingDirLocal } = {}) {
    if (cardState !== 'idle') return;
    const side = handSide === 'left' ? -1 : 1;
    const pull = action === 'pull';
    // Project distant handles into reach while keeping their screen direction.
    const depth = Math.max(0.01, -(targetLocal?.z ?? -0.62));
    const reach = clamp(depth, pull ? 0.5 : 0.4, pull ? 0.67 : 0.52);
    const scale = Math.min(1, reach / depth);
    gesture = {
      kind: pull ? 'pull' : 'push', side, time: 0, duration: pull ? 0.76 : 0.65,
      x: clamp((targetLocal?.x ?? side * 0.11) * scale, -0.26, 0.26),
      y: clamp((targetLocal?.y ?? -0.06) * scale, -0.17, 0.11),
      z: -reach,
      swing: clamp(swingDirLocal?.x ?? 0, -1, 1),
    };
  }

  function triggerInteractTap() {
    // Generic interactions leave the hands stowed.
  }

  function triggerBagPunch(side = null) {
    if (cardState !== 'idle') return;
    side ??= nextPunchSide;
    nextPunchSide = -side;
    // Chain fast jabs and crosses from the current guard or follow-through.
    const from = gesture?.kind === 'punch' && gesture.time > 0
      ? arms.map(({ wrist, hand }) => ({ position: wrist.position.clone(), rotation: hand.quaternion.clone() }))
      : null;
    gesture = { kind: 'punch', side, time: 0, duration: 0.48, from };
  }

  function pickUpCard(data, texture) {
    gesture = null;
    applyCard(data, texture);
    card.visible = true;
    cardState = 'lifting';
    cardT = swapT = 0;
    onCardReturned = null;
  }

  function swapHeldCard(data, texture) {
    applyCard(data, texture);
    swapT = 1;
  }

  function putDownCard(onDone = null) {
    if (cardState === 'idle') {
      onDone?.();
      return;
    }
    cardState = 'lowering';
    onCardReturned = onDone;
  }

  function clearHeldCard() {
    cardState = 'idle';
    cardT = swapT = 0;
    card.visible = false;
    onCardReturned = null;
  }

  function animateCard(dt, elapsed, wideViewport) {
    if (cardState === 'lifting') {
      cardT = Math.min(1, cardT + dt * 3.4);
      if (cardT === 1) cardState = 'holding';
    } else if (cardState === 'lowering') {
      cardT = Math.max(0, cardT - dt * 4.2);
      if (cardT === 0) {
        const done = onCardReturned;
        clearHeldCard();
        done?.();
      }
    }
    if (cardState === 'idle') return 0;
    swapT = Math.max(0, swapT - dt * 4.5);
    const lift = smoothstep(cardT, 0, 1);
    const kick = Math.sin(swapT * Math.PI) ** 2;
    const inspectX = wideViewport ? -0.155 : 0;
    // Draw the card cleanly up from below the frame into reading position.
    card.position.set(
      lerp(inspectX * 0.65, inspectX + Math.sin(elapsed * 1.45) * 0.003, lift),
      lerp(-0.62, -0.014 + Math.cos(elapsed * 1.15) * 0.003, lift) - kick * 0.009,
      lerp(-0.46, -0.435, lift) - kick * 0.018);
    card.rotation.set(lerp(-0.22, -0.035, lift),
      lerp(0.12, wideViewport ? 0.28 : 0.015, lift) + kick * 0.17,
      lerp(-0.1, -0.035 + Math.sin(elapsed * 1.2) * 0.012, lift));
    return 1;
  }

  function update(dt, elapsed, state) {
    const {
      moving = false, walk = 0, stepLen = 0.86, yaw = 0, pitch = 0,
      cameraPos = null, travel = false, wideViewport = true,
    } = state;
    walkBlend = damp(walkBlend, moving ? 1 : 0, 10, dt);
    const phase = walk * Math.PI / Math.max(0.001, stepLen);
    stride(cameraPos, yaw, phase, walkBlend, travel);
    const turn = yaw - (prevYaw ?? yaw);
    lookX = damp(lookX, clamp(Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.8, -0.04, 0.04), 11, dt);
    lookY = damp(lookY, clamp((pitch - (prevPitch ?? pitch)) * 1.4, -0.03, 0.03), 11, dt);
    prevYaw = yaw;
    prevPitch = pitch;

    const pinch = animateCard(dt, elapsed, wideViewport);
    if (gesture) {
      gesture.time += dt;
      if (gesture.time >= gesture.duration) gesture = null;
    }
    const doorGesture = gesture && (gesture.kind === 'push' || gesture.kind === 'pull') ? gesture : null;
    const showForPunch = gesture?.kind === 'punch';
    const u = gesture ? gesture.time / gesture.duration : 0;
    let anyHandVisible = false;

    for (const { side, wrist, arm, hand, pose, showWraps } of arms) {
      const showForCard = pinch > 0;
      const showForDoor = !showForCard && doorGesture?.side === side;
      wrist.visible = showForCard || showForDoor || showForPunch;
      showWraps(showForPunch);
      if (!wrist.visible) continue;
      anyHandVisible = true;

      // Hidden stowed rest pose below the bottom of the camera frustum.
      wrist.position.set(
        side * (wideViewport ? 0.26 : 0.16) + lookX * 0.35,
        -0.58 + lookY * 0.25,
        -0.28);
      hand.rotation.set(0.32, side * 0.36, side * 0.24, 'YXZ');
      let curl = 0.28, spread = 0.2, opposition = 0.5, point = 0;
      let roll = side * 0.13;

      if (showForPunch) {
        const lift = smoothstep(u, 0, 0.24) * (1 - smoothstep(u, 0.74, 1));
        const active = gesture.side === side;
        const reach = active ? smoothstep(u, 0.21, 0.43) * (1 - smoothstep(u, 0.52, 0.77)) : 0;
        const recoil = active ? smoothstep(u, 0.43, 0.48) * (1 - smoothstep(u, 0.48, 0.56)) : 0;
        const cross = side > 0;
        target.set(
          side * lerp(wideViewport ? 0.155 : 0.082, cross ? 0.024 : 0.045, reach),
          -0.099 + 0.055 * reach + 0.006 * recoil,
          -0.27 - (cross ? 0.33 : 0.29) * reach + 0.032 * recoil);
        const from = u < 0.24 && gesture.from?.[cross ? 1 : 0];
        if (from) wrist.position.copy(from.position);
        wrist.position.lerp(target, lift);
        // Turn the thumb-up guard palm-down, keeping the wrist straight at impact.
        hand.rotation.set(lerp(0.99, 0.38, reach), side * lerp(0.16, 0.24, reach),
          -side * lerp(0.97, -0.05, reach), 'YXZ');
        if (from) hand.quaternion.slerp(from.rotation, 1 - lift);
        arm.quaternion.copy(hand.quaternion);
        pose(1, 0, 1, 0, 0);
        continue;
      }

      if (showForCard) {
        // Grip the card edges in the blank margins beside the barcode as it rises from below.
        target.set(side * 0.126, side < 0 ? -0.141 : -0.15, 0.07);
        target.applyQuaternion(card.quaternion).add(card.position);
        rotation.setFromEuler(angles.set(0.14, 0, -side * Math.PI / 2, 'XYZ'));
        rotation.premultiply(card.quaternion);
        wrist.position.copy(target);
        hand.quaternion.copy(rotation);
        roll = -side * 0.94;
      } else if (showForDoor) {
        const { kind, x, y, z, swing: lateral } = doorGesture;
        let reach;
        if (kind === 'push') {
          reach = smoothstep(u, 0, 0.24) * (1 - smoothstep(u, 0.68, 1));
          const push = smoothstep(u, 0.24, 0.62);
          target.set(x + lateral * 0.16 * push, y - 0.052 + 0.02 * push, z + 0.023 - 0.17 * push);
          angles.set(1.5 + 0.045 * push, -lateral * 0.18 * push, side * 0.09, 'YXZ');
          curl = lerp(curl, 0.015, reach);
          spread = lerp(spread, 0.55 + 0.22 * push, reach);
          opposition = lerp(opposition, 0.015, reach);
          roll = lerp(roll, 0, reach);
        } else {
          reach = smoothstep(u, 0, 0.24) * (1 - smoothstep(u, 0.78, 1));
          const grip = smoothstep(u, 0.22, 0.38) * (1 - smoothstep(u, 0.73, 0.89));
          const twist = smoothstep(u, 0.32, 0.46) * (1 - smoothstep(u, 0.58, 0.81));
          const pull = smoothstep(u, 0.43, 0.75);
          target.set(x + side * 0.039 + lateral * 0.15 * pull, y + 0.019 - 0.018 * pull,
            z + 0.083 + Math.min(0.22, -z - 0.39) * pull);
          angles.set(0.22 - 0.14 * pull, side * 0.2 + lateral * 0.16 * pull,
            -side * (0.58 + 0.55 * twist), 'YXZ');
          curl = lerp(curl, 0.12 + 0.84 * grip, reach);
          opposition = lerp(opposition, 0.16 + 0.82 * grip, reach);
          roll -= side * 0.46 * twist;
        }
        wrist.position.lerp(target, reach);
        hand.quaternion.slerp(rotation.setFromEuler(angles), reach);
      }

      // Aim the sleeve towards a low elbow independently of wrist extension.
      elbow.set(side * (wideViewport ? 0.34 : 0.23), -0.58, 0.06);
      elbow.sub(wrist.position).normalize();
      arm.quaternion.setFromUnitVectors(back, elbow);
      arm.rotateZ(roll);
      pose(curl, spread, opposition, point, pinch);
    }
    fill.visible = anyHandVisible;
  }

  return {
    viewGroup,
    feetGroup: feet,
    triggerDoorAction,
    triggerInteractTap,
    triggerBagPunch,
    pickUpCard,
    swapHeldCard,
    putDownCard,
    clearHeldCard,
    isHoldingCard: () => cardState !== 'idle',
    update,
  };
}
