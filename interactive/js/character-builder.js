import * as THREE from '../vendor/three.module.min.js';

const down = new THREE.Vector3(0, -1, 0);
const sphere = new THREE.SphereGeometry(1, 12, 9);
const cube = new THREE.BoxGeometry(1, 1, 1);
const rod = new THREE.CylinderGeometry(1, 1, 1, 10);
const hairCap = new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, 1.46);

function place(parent, child, x, y, z) {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

function pivot(parent, name, x, y, z) {
  const joint = place(parent, new THREE.Group(), x, y, z);
  joint.name = name;
  return joint;
}

function shape(parent, geo, mat, x, y, z, w, h, d) {
  const mesh = place(parent, new THREE.Mesh(geo, mat), x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function material(color, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness: metalness ? 0.38 : 0.83 });
}

function addTool(hand, type, metal, accent, ink) {
  const tool = pivot(hand, type, 0, 0, 0);
  if (type === 'wrench') {
    shape(tool, cube, metal, 0, 0, 0.058, 0.035, 0.019, 0.25);
    shape(tool, cube, accent, 0, 0, -0.035, 0.04, 0.025, 0.1);
    shape(tool, new THREE.TorusGeometry(0.044, 0.013, 6, 16, Math.PI * 1.48),
      metal, 0, 0, 0.21, 1, 1, 1).rotation.set(-Math.PI / 2, 0, -Math.PI / 4);
  } else if (type === 'caliper') {
    shape(tool, cube, metal, 0, 0, 0.032, 0.26, 0.02, 0.018);
    for (const side of [-1, 1]) {
      shape(tool, cube, metal, side * 0.085, 0, 0.078, 0.016, 0.023, 0.108);
    }
    shape(tool, cube, ink, 0.082, 0.013, 0.032, 0.054, 0.028, 0.038);
  } else {
    shape(tool, rod, accent, 0, 0.025, 0, 0.012, 0.174, 0.012);
    shape(tool, new THREE.ConeGeometry(0.012, 0.04, 8), metal, 0, -0.082, 0, 1, 1, 1).rotation.z = Math.PI;
    shape(tool, rod, ink, 0, 0.108, 0, 0.013, 0.026, 0.013);
    tool.rotation.set(type === 'stylus' ? -1.97 : -0.52, 0, 0.26);
  }
  return tool;
}

// Arms use a two-bone solve. Targets and bend directions are local to the chest,
// so moving or scaling the complete figure doesn't change the reach.
function createArm(chest, side, shirt, skin, accent) {
  const name = side < 0 ? 'right' : 'left';
  const shoulder = pivot(chest, name + 'Shoulder', side * 0.213, 0.425, 0);
  const upperArm = pivot(shoulder, name + 'UpperArm', 0, 0, 0);
  const forearm = pivot(upperArm, name + 'Forearm', 0, -0.298, 0);
  const hand = pivot(forearm, name + 'Hand', 0, -0.286, 0);
  shape(upperArm, sphere, shirt, 0, -0.115, 0, 0.085, 0.203, 0.088);
  shape(upperArm, rod, accent, 0, -0.242, 0, 0.075, 0.035, 0.075);
  shape(forearm, sphere, skin, 0, -0.119, 0, 0.059, 0.171, 0.059);
  shape(hand, sphere, skin, 0, 0, 0, 0.061, 0.054, 0.073);
  shape(hand, sphere, skin, -side * 0.046, 0.019, 0.018, 0.027, 0.027, 0.046);

  const axis = new THREE.Vector3(), bend = new THREE.Vector3(), elbow = new THREE.Vector3();
  const inv = new THREE.Quaternion();
  const a = -forearm.position.y, b = -hand.position.y;
  function reach(x, y, z, tilt = 0, twist = 0, roll = 0) {
    axis.set(x, y, z).sub(shoulder.position);
    const distance = THREE.MathUtils.clamp(axis.length(), Math.abs(a - b) + 0.001, a + b - 0.001);
    axis.normalize();
    bend.set(side * 0.55, -1, -0.55);
    bend.addScaledVector(axis, -bend.dot(axis)).normalize();
    const along = (a * a - b * b + distance * distance) / (2 * distance);
    elbow.copy(axis).multiplyScalar(along).addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
    upperArm.quaternion.setFromUnitVectors(down, bend.copy(elbow).normalize());
    axis.multiplyScalar(distance).sub(elbow).normalize();
    forearm.quaternion.setFromUnitVectors(down, axis);
    hand.rotation.set(tilt, twist, roll);
    hand.quaternion.premultiply(inv.copy(forearm.quaternion).invert());
    forearm.quaternion.premultiply(inv.copy(upperArm.quaternion).invert());
  }
  return { shoulder, upperArm, forearm, hand, reach };
}

// Faces +Z, with the origin on the floor. Seated figures fit a 0.45-unit seat.
export function createStylizedPerson(options = {}) {
  const {
    skinColor = '#b97550', shirtColor = '#39646c', pantsColor = '#293343',
    hairColor = '#251c1c', accentColor = '#ecac57', pose = 'standing_tune',
    scale = 1, accessory = null,
  } = options;
  const seated = pose.startsWith('seated');
  const skin = material(skinColor), hair = material(hairColor), shirt = material(shirtColor);
  const pants = material(pantsColor), accent = material(accentColor), ink = material('#241e23');
  const metal = material('#bdcad1', 0.65), sole = material('#c9ae87');
  const group = new THREE.Group();
  group.name = pose;
  group.scale.setScalar(scale);
  const hips = pivot(group, 'hips', 0, seated ? 0.55 : 0.879, 0);
  shape(hips, sphere, pants, 0, 0, 0, 0.226, 0.136, 0.151);
  for (const side of [-1, 1]) {
    const x = side * 0.113;
    const thigh = pivot(hips, 'thigh', x, 0, 0);
    thigh.rotation.x = seated ? -Math.PI / 2 : -0.048;
    shape(thigh, sphere, pants, 0, -0.185, 0, 0.108, 0.284, 0.115);
    const shin = pivot(thigh, 'shin', 0, -0.37, 0);
    shin.rotation.x = -thigh.rotation.x + (seated ? 0.105 : side * 0.088);
    shape(shin, sphere, pants, 0, -0.181, 0, 0.088, 0.251, 0.09);
    const shoe = pivot(shin, 'shoe', 0, seated ? -0.46 : -0.419, 0.042);
    shoe.rotation.set(-thigh.rotation.x - shin.rotation.x, side * 0.1, 0);
    shape(shoe, sphere, ink, 0, 0, 0, 0.098, 0.086, 0.162);
    shape(shoe, sphere, sole, 0, -0.061, 0.005, 0.098, 0.03, 0.165);
  }
  const chest = pivot(hips, 'chest', 0, 0, 0);
  shape(chest, sphere, shirt, 0, 0.245, 0, 0.256, 0.332, 0.172);
  shape(chest, rod, shirt, 0, 0.13, 0, 0.224, 0.235, 0.157);
  shape(chest, rod, pants, 0, 0.019, 0, 0.228, 0.052, 0.161);
  shape(chest, rod, accent, 0, 0.525, 0, 0.129, 0.041, 0.119);
  shape(chest, rod, skin, 0, 0.578, 0, 0.086, 0.131, 0.083);
  const head = pivot(chest, 'head', 0, 0.609, 0);
  shape(head, sphere, skin, 0, 0.179, 0.014, 0.201, 0.228, 0.197);
  shape(head, sphere, skin, 0, 0.141, 0.207, 0.029, 0.029, 0.022);
  shape(head, hairCap, hair, 0, 0.194, -0.006, 0.218, 0.247, 0.213).rotation.x = -0.29;
  shape(head, sphere, hair, -0.06, 0.322, 0.143, 0.146, 0.063, 0.077).rotation.z = 0.22;
  const eyes = [];
  for (const side of [-1, 1]) {
    shape(head, sphere, skin, side * 0.194, 0.158, 0, 0.034, 0.055, 0.038);
    shape(head, sphere, hair, side * 0.188, 0.234, 0.014, 0.024, 0.081, 0.079);
    eyes.push(shape(head, sphere, ink, side * 0.078, 0.175, 0.194, 0.014, 0.022, 0.012));
    shape(head, sphere, hair, side * 0.081, 0.226, 0.19, 0.042, 0.009, 0.01).rotation.z = -side * 0.115;
  }
  shape(head, new THREE.TorusGeometry(0.053, 0.005, 5, 12, 1.35), ink,
    0, 0.144, 0.194, 1, 1, 1).rotation.z = -Math.PI / 2 - 0.675;
  if (accessory === 'glasses') {
    const rim = new THREE.TorusGeometry(0.062, 0.008, 6, 16);
    for (const side of [-1, 1]) {
      shape(head, rim, ink, side * 0.081, 0.176, 0.212, 1, 0.84, 1).rotation.y = side * 0.22;
      shape(head, cube, ink, side * 0.171, 0.18, 0.102, 0.012, 0.012, 0.205).rotation.y = -side * 0.27;
    }
    shape(head, cube, ink, 0, 0.185, 0.224, 0.047, 0.012, 0.012);
  } else if (accessory === 'headset') {
    shape(head, new THREE.TorusGeometry(0.225, 0.018, 6, 16, Math.PI), ink, 0, 0.173, 0, 1, 1.27, 1);
    for (const side of [-1, 1]) {
      shape(head, sphere, ink, side * 0.221, 0.166, 0, 0.047, 0.09, 0.075);
      shape(head, sphere, accent, side * 0.256, 0.166, 0, 0.019, 0.056, 0.046);
    }
    shape(head, cube, ink, -0.165, 0.115, 0.128, 0.012, 0.012, 0.255).rotation.set(0.35, 0.47, 0);
    shape(head, sphere, ink, -0.105, 0.078, 0.239, 0.032, 0.02, 0.02);
  } else if (accessory === 'beret') {
    shape(head, sphere, accent, 0.027, 0.389, -0.021, 0.246, 0.102, 0.226).rotation.z = -0.22;
    shape(head, rod, accent, 0.049, 0.492, -0.021, 0.016, 0.04, 0.016);
  }

  const left = createArm(chest, 1, shirt, skin, accent);
  const right = createArm(chest, -1, shirt, skin, accent);
  const tools = { standing_tune: 'wrench', standing_draft: 'caliper', seated_write: 'pen', seated_draw: 'pen', standing_wire: 'stylus' };
  const tool = tools[pose] ? addTool(right.hand, tools[pose], metal, accent, ink) : null;

  function update(elapsed) {
    const t = elapsed, beat = Math.sin(t * 2.45), breath = Math.sin(t * 1.86);
    const writing = pose === 'seated_write', watching = pose === 'standing_watch';
    chest.rotation.x = (seated ? 0.145 : watching ? 0.018 : 0.078) + 0.009 * breath;
    chest.position.y = 0.005 * breath;
    head.rotation.x = (seated ? 0.38 : watching ? -0.08 : pose === 'standing_wire' ? 0 : 0.31) + 0.035 * beat;
    head.rotation.y = (watching ? 0.27 : 0.09) * Math.sin(t * 0.94) - 0.055;
    const blink = 1 - Math.pow(Math.max(0, Math.cos(t * 1.46)), 480);
    for (const eye of eyes) eye.scale.y = 0.003 + 0.019 * blink;
    if (seated) {
      const stroke = Math.sin(t * (writing ? 13 : 4.7));
      const x = writing ? 0.071 * Math.sin(t * 1.33) + 0.014 * stroke : 0.091 * stroke;
      // Page heights relative to the seat risers. The drawing board slopes
      // up away from the artist (leaning towards them), so the hand follows its incline.
      const z = 0.435 + (writing ? 0.012 : 0.06) * Math.cos(t * (writing ? 18 : 3));
      const page = writing ? 0.765 : 0.692 + 0.29 * (z - 0.435);
      const localHeight = (page - hips.position.y - chest.position.y + z * Math.sin(chest.rotation.x)) / Math.cos(chest.rotation.x);
      right.reach(-0.142 + x, localHeight + 0.092, z, 0, 0.08 * beat, stroke * 0.1);
      left.reach(0.196, localHeight + 0.049, 0.387, -0.18);
    } else if (pose === 'standing_wire') {
      right.reach(-0.127 + 0.109 * beat, 0.501 + 0.134 * Math.cos(t * 1.7), 0.474, 0.14 * beat);
      left.reach(0.171, 0.467 + 0.057 * beat, 0.404 + 0.035 * Math.cos(t * 1.7));
    } else if (watching) {
      right.reach(-0.154, 0.206 + 0.012 * Math.sin(t * 6), 0.399, -0.31);
      left.reach(0.139 + 0.035 * beat, 0.221, 0.402, -0.16);
    } else if (pose === 'standing_draft') {
      right.reach(-0.098 + 0.047 * beat, 0.219 + 0.03 * Math.cos(t * 2.45), 0.408, 0.24, beat * 0.21);
      left.reach(0.109, 0.206, 0.438 + 0.019 * beat);
    } else {
      const turn = 0.48 * beat;
      right.reach(-0.1 - 0.204 * Math.sin(turn), 0.204, 0.53 - 0.204 * Math.cos(turn), 0.16, turn);
      left.reach(0.149, 0.178, 0.434);
    }
  }
  update(0);
  return { group, parts: { hips, chest, head, left, right, tool }, update };
}

function surface(width, height) {
  const canvas = document.createElement('canvas');
  const density = Math.min(2, 2048 / Math.max(width, height));
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.textBaseline = 'middle';
  return ctx;
}

function texture(ctx) {
  const map = new THREE.CanvasTexture(ctx.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function letter(ctx, text, x, y, width, size, weight, color, family) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${family}`;
  const measured = ctx.measureText(text).width;
  if (measured > width) ctx.font = `${weight} ${size * width / measured}px ${family}`;
  ctx.fillText(text, x, y);
}

export function createCanvasSign(lines, options = {}) {
  const {
    width = 512, height = 256, bg = '#1a1410', border = '#f09458',
    titleColor = '#f5efe6', subColor = '#d4a373', fontFamily = 'Inter, sans-serif',
    align = 'center', padding = 24, badge = null,
  } = options;
  const ctx = surface(width, height);
  const pad = Math.min(padding, height * 0.14, width * 0.14);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(1, Math.min(width, height) / 85);
    const margin = ctx.lineWidth * 1.9;
    ctx.strokeRect(margin, margin, width - 2 * margin, height - 2 * margin);
  }
  const rows = Array.isArray(lines) ? lines : String(lines).split('\n');
  const lineHeight = (height - 2 * pad) / (rows.length + (badge ? 0.78 : 0) + 0.29);
  ctx.textAlign = align;
  const x = align === 'center' ? width / 2 : align === 'right' ? width - pad : pad;
  const available = width - 2 * pad;
  let y = pad;
  if (badge) {
    letter(ctx, badge, x, y + lineHeight * 0.38, available, lineHeight * 0.49, 700, border || subColor, fontFamily);
    y += lineHeight * 0.78;
  }
  rows.forEach((row, index) => {
    const first = index === 0;
    const step = lineHeight * (first ? 1.29 : 1);
    letter(ctx, row, x, y + step / 2, available, step * (first ? 0.78 : 0.67),
      first ? 800 : 500, first ? titleColor : subColor, fontFamily);
    y += step;
  });
  return texture(ctx);
}

export function createIdBadgeTexture(card) {
  const ctx = surface(400, 600);
  const age = Number(card.age || 0);
  const isActive = card.active ?? age === 0;
  const ink = age > 0.6 ? '#3a3126' : age > 0 ? '#2b2926' : '#192637';
  const slate = age > 0.6 ? '#6b5e4c' : age > 0 ? '#5c554b' : '#475669';
  const label = (text, y, size, weight, color = ink, family = 'Inter, sans-serif') =>
    letter(ctx, text, 200, y, 354, size, weight, color, family);
  ctx.textAlign = 'center';
  // Crisp white stock for current Panasonic badge; progressively yellowed/aged stock for older roles.
  ctx.fillStyle = age >= 0.9 ? '#e3d4b4' : age >= 0.5 ? '#ece0c7' : age > 0 ? '#f3ebd8' : '#f9f8f2';
  ctx.fillRect(0, 0, 400, 600);
  ctx.fillStyle = card.accentColor;
  ctx.fillRect(0, 0, 400, 104);
  ctx.fillRect(0, 587, 400, 13);
  ctx.fillStyle = '#10182c55';
  ctx.fillRect(0, 0, 400, 99);
  if (age > 0) {
    // Slightly fade the colored header band on older cards.
    ctx.fillStyle = `rgba(218, 196, 156, ${0.22 + age * 0.3})`;
    ctx.fillRect(0, 0, 400, 104);
    ctx.fillRect(0, 587, 400, 13);
  }
  ctx.fillStyle = '#202530';
  ctx.beginPath();
  ctx.roundRect(157, 13, 86, 12, 6);
  ctx.fill();
  label(card.company, 63, 32, 800, age > 0 ? '#f2ead9' : '#fff');
  // Status pill on current active badge.
  if (isActive) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.roundRect(292, 114, 92, 26, 13);
    ctx.fill();
    letter(ctx, 'ACTIVE', 338, 128, 84, 14, 800, '#ffffff');
  }
  // Silhouette inside a colored, double-ring portrait frame.
  ctx.save();
  ctx.beginPath();
  ctx.arc(200, 208, 76, 0, 2 * Math.PI);
  ctx.strokeStyle = card.accentColor;
  ctx.globalAlpha = age > 0 ? 1 - age * 0.4 : 1;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(200, 208, 68, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = age > 0.6 ? '#cbbda0' : age > 0 ? '#d8cfbc' : '#dbe2e6';
  ctx.fillRect(130, 138, 140, 140);
  ctx.fillStyle = slate;
  ctx.beginPath();
  ctx.ellipse(200, 192, 32, 38, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(200, 275, 61, 43, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
  label('Abhiram Sharma', 327, 37, 800);
  label(card.role, 367, 25, 700);
  label(card.subrole, 401, 19, 500, slate);
  label(card.dates, 441, 21, 600, slate);
  ctx.fillStyle = age > 0 ? '#b7aa92' : '#c8cdd2';
  ctx.fillRect(28, 467, 344, 2);
  ctx.fillStyle = ink;
  const bits = Array.from(card.badgeCode, c => c.charCodeAt(0).toString(2).padStart(8, '0')).join('10');
  const pattern = '1011' + bits + '1101';
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '1') ctx.fillRect(200 + (i - pattern.length / 2) * 3, 489, 3, 42);
  }
  label(card.badgeCode, 556, 22, 700, ink, 'monospace');

  // Weathering, scuffs, creases, patina & vintage ARCHIVED stamp on older ID cards.
  if (age > 0) {
    // Warm sepia vignette around corners & edges.
    const vig = ctx.createRadialGradient(200, 300, 140, 200, 300, 380);
    vig.addColorStop(0, 'rgba(120, 86, 40, 0)');
    vig.addColorStop(1, `rgba(92, 62, 26, ${0.14 + age * 0.24})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 400, 600);

    // Subtle deterministic wear speckles & fold creases.
    let s = card.id.length * 917 + 13;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    ctx.fillStyle = `rgba(96, 68, 34, ${0.06 + age * 0.08})`;
    for (let i = 0; i < Math.round(90 * age); i++) {
      ctx.fillRect(rnd() * 400, rnd() * 600, 2 + rnd() * 5, 1 + rnd() * 3);
    }
    ctx.strokeStyle = `rgba(255, 248, 232, ${0.18 + age * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 180 + age * 40);
    ctx.lineTo(400, 235 + age * 25);
    if (age > 0.6) {
      ctx.moveTo(28, 430);
      ctx.lineTo(385, 360);
    }
    ctx.stroke();

    // Angled faded rubber-ink PAST / ARCHIVED stamp.
    ctx.save();
    ctx.translate(208, 464);
    ctx.rotate(-0.18);
    const stampColor = age > 0.6 ? 'rgba(138, 46, 36, 0.72)' : 'rgba(148, 62, 42, 0.56)';
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(-114, -24, 228, 48);
    ctx.strokeStyle = stampColor;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-108, -18, 216, 36);
    letter(ctx, age > 0.6 ? 'ARCHIVED · PAST' : 'PAST ROLE', 0, 0, 204, 22, 800, stampColor, 'monospace');
    ctx.restore();
  }
  return texture(ctx);
}
