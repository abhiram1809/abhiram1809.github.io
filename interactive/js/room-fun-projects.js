import * as THREE from '../vendor/three.module.min.js';
import { FUN_ROOM_EXHIBITS } from '../data/portfolio-data.js';
import { createCanvasSign } from './character-builder.js';
import { createChessReplay } from './chess-replay.js';
import { createRoomKit } from './room-main-projects.js?v=2';

const PI = Math.PI, TAU = 2*PI;
const mint = 0x63ffb1, violet = 0xbc8aff, gold = 0xffc16a, cyan = 0x64eaff;
const dark = 0x19192b, brass = 0xd79946, walnut = 0x703927;
const v = (x, y, z) => new THREE.Vector3(x, y, z);

function posters(k) {
  const { shell, node, box, artwork, sign } = k;
  const titles = ['NIGHT MOVES', 'WILD CIRCUITS', 'AFTER HOURS', 'STORY MODE'];
  const colors = [gold, mint, violet, 0xff8077];
  for (let i = 0; i < 4; i++) {
    const side = i%2 ? 1 : -1;
    const frame = node(shell, -6+side*5.38, 2.55, i < 2 ? -9.02 : -14.43);
    frame.rotation.y = -side*PI/2;
    box(frame, brass, 0, 0, 0, 1.56, 2.14, 0.072, 'alloy');
    artwork(frame, 0, 0, 0.04, 1.5, 2.08, (ctx, w, h) => {
      const color = '#' + new THREE.Color(colors[i]).getHexString();
      ctx.fillStyle = '#15142e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(w*0.5, h*0.37, w*0.31, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#15142e';
      if (i%2) {
        ctx.beginPath();
        ctx.arc(w*0.61, h*0.32, w*0.24, 0, TAU);
        ctx.fill();
      }
      for (let j = 0; j < 24; j++) {
        const x = j*w/24, y = h*(0.58+0.077*Math.cos(j*0.55+i)+0.035*Math.cos(j*2+i));
        ctx.fillStyle = '#252347';
        ctx.fillRect(x, y, w/24+1, h-y);
        ctx.fillStyle = color;
        for (let n = 0; n < 4; n++) if ((n+j+i)%3) ctx.fillRect(x+9, y+15+n*21, 9, 7);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      for (let j = 0; j < 7; j++) {
        ctx.beginPath();
        ctx.moveTo(0, 780+j*13);
        ctx.bezierCurveTo(225, 640+j*15, 550, 915-j*12, w, 725+j*15);
        ctx.stroke();
      }
    });
    sign(frame, [titles[i]], 0, -0.805, 0.046, 1.24, 0.25, colors[i]);
  }
}

function comicStudio(k) {
  const { station, node, box, drum, orb, ring, motion, sign, artwork, animate, glow, person, collider, light } = k;
  const p = station('lantern_comic', 'GREEN LANTERN · AWAKENING', -8.8, -11.5, PI/2, 2.74, 1.46, 0.765, mint);
  const board = node(p, -0.18, 0.907, -0.042);
  board.rotation.x = -1.415;
  box(board, dark, 0, 0, 0, 1.59, 1.31, 0.067);
  box(board, mint, 0, 0, 0.036, 1.53, 1.25, 0.012, 'lit');
  artwork(board, 0, 0, 0.045, 1.48, 1.2, (ctx, w, h) => {
    ctx.fillStyle = '#edffe2';
    ctx.fillRect(0, 0, w, h);
    const frames = [[22, 21, 440, 257], [476, 21, 270, 257], [22, 292, 280, 307], [316, 292, 430, 307]];
    frames.forEach(([x, y, width, height], i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, width, height);
      ctx.clip();
      ctx.fillStyle = i%2 ? '#085542' : '#0a2b35';
      ctx.fillRect(x, y, width, height);
      ctx.translate(x+width*0.55, y+height*0.48);
      for (let j = 0; j < 36; j++) {
        ctx.rotate(TAU/36);
        ctx.fillStyle = j%3 ? '#24ad75' : '#acfdb0';
        ctx.fillRect(76+18*Math.sin(j*5), 0, width, j%5+1);
      }
      ctx.fillStyle = '#b6ffc4';
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#0e3d38';
      ctx.rotate(i*0.25);
      ctx.fillRect(-24, -24, 48, 48);
      ctx.restore();
    });
  });
  sign(board, ['GREEN LANTERN · AWAKENING'], 0, 0.478, 0.049, 1.28, 0.163, mint);
  for (let i = 0; i < 5; i++) {
    const issue = node(p, 0.949, 0.79+i*0.043, 0.25);
    issue.rotation.y = 0.05*Math.sin(i*7);
    box(issue, i%2 ? 0x245557 : 0x4c3073, 0, 0, 0, 0.54, 0.042, 0.73);
    box(issue, 0xe9ceab, 0.008, 0, 0.004, 0.54, 0.026, 0.738);
    if (i === 4) sign(issue, ['GREEN LANTERN', 'AWAKENING', 'ISSUE 05'], 0, 0.023, 0, 0.5, 0.69, mint, '#0f4637')
      .rotation.x = -PI/2;
  }
  for (const x of [0.84, 1.12]) {
    drum(p, dark, x, 0.883, -0.39, 0.101, 0.236);
    drum(p, brass, x, 0.994, -0.39, 0.106, 0.037, 'alloy');
    for (let j = 0; j < 4; j++) {
      const marker = drum(p, [mint, violet, gold, 0xff7268][j], x+(j-1.5)*0.035,
        1.046+j*0.021, -0.39+0.024*Math.sin(j), 0.016, 0.26);
      marker.rotation.z = (1.5-j)*0.18;
    }
  }
  person(p, 'seated_draw', 'beret', -0.39, -0.94, 0.18, 0x365672, 0xb16ae8);
  collider(p, -0.39, -0.94, 0.85, 0.67);

  // A faceted energy cell suspended in an open copper cage with a pivoting handle.
  const cell = motion(node(p, 0.24, 1.933, 0.046));
  const green = 0x107b58;
  k.shape(cell, new THREE.OctahedronGeometry(0.242), mint, 0, 0, 0, 'lit').scale.y = 1.34;
  for (const s of [-1, 1]) {
    drum(cell, green, 0, s*0.285, 0, 0.27, 0.098, 'alloy');
    drum(cell, 0x65ffd0, 0, s*0.233, 0, 0.246, 0.026, 'lit');
    drum(cell, brass, 0, s*0.344, 0, 0.182, 0.035, 'alloy');
    orb(cell, green, s*0.282, 0.23, 0, 0.056, 'alloy');
  }
  for (let i = 0; i < 6; i++) {
    const rail = node(cell);
    rail.rotation.y = TAU*i/6;
    box(rail, green, 0, 0, 0.243, 0.041, 0.48, 0.046, 'alloy');
    box(rail, brass, 0, 0, 0.271, 0.01, 0.44, 0.012, 'alloy');
  }
  k.shape(cell, new THREE.TorusGeometry(0.285, 0.025, 8, 28, PI), green, 0, 0.23, 0, 'alloy');
  glow(cell, mint, 0, 0, 0, 1.54, 0.68);
  light(p, 0x41ffa1, 0.23, 1.68, 0.09, 2.3, 3.8);
  const band = motion(node(p));
  ring(band, brass, 0, 0, 0, 0.093, 0.023, 'alloy');
  orb(band, mint, 0, 0.1, 0, 0.065, 'lit', 0.042, 0.062);
  glow(band, mint, 0, 0.113, 0, 0.36);
  const motes = Array.from({ length: 17 }, (_, i) => motion(orb(p, i%2 ? mint : 0xd5ffc2, 0, 0, 0, 0.012, 'lit')));
  animate(t => {
    cell.position.y = 1.935+0.071*Math.sin(1.6*t);
    cell.rotation.y = t*0.6;
    band.position.set(0.24+0.68*Math.cos(t*1.8), 1.9+0.26*Math.sin(t*1.8), 0.55*Math.sin(t*1.8));
    band.rotation.set(t*0.72, t*2.38, 0.32);
    motes.forEach((m, i) => {
      const f = (t*0.32+i/17)%1, a = t+i*2.4;
      m.position.set(0.24+0.52*Math.cos(a), 1.31+f*1.33, 0.48*Math.sin(a));
      m.scale.setScalar(0.017*Math.sin(f*PI));
    });
  });
}

function terrarium(k) {
  const { station, node, box, drum, orb, ring, link, motion, animate, sign, glow, light } = k;
  const p = station('flysim_terrarium', 'FLYSIM · NEURAL FORAGING', -2.5, -11.2, -PI/2, 2.16, 1.87, 0.83, cyan, dark, 1.46);
  drum(p, brass, 0, 0.884, 0, 0.887, 0.108, 'alloy');
  drum(p, 0x385733, 0, 0.957, 0, 0.856, 0.096);
  ring(p, cyan, 0, 0.945, 0, 0.862, 0.022, 'lit').rotation.x = PI/2;
  for (let i = 0; i < 78; i++) {
    const a = 2.39996*i, r = 0.775*Math.sqrt(i/78);
    orb(p, [0x507d3e, 0x719045, 0x406b4c][i%3], r*Math.cos(a), 1.004, r*Math.sin(a),
      0.066+i%5*0.01, 'matte', 0.045, 0.086);
  }
  const colors = [gold, 0xff4b65, violet, 0x32e4ce];
  // Petal clusters sit directly below the four outer loops of the flight path.
  const phases = [PI/4, 3*PI/4, 5*PI/4, 7*PI/4];
  phases.forEach((a, i) => {
    const x = 0.58*Math.sin(a), z = 0.315*Math.sin(2*a);
    const flower = node(p, x, 1.003, z);
    const h = 0.274+0.042*Math.sin(a);
    drum(flower, 0x338054, 0, h/2, 0, 0.018, h);
    for (const s of [-1, 1]) {
      orb(flower, 0x5cb45d, 0.059*s, 0.112, 0, 0.098, 'matte', 0.022, 0.047).rotation.z = s*0.68;
    }
    const bloom = node(flower, 0, h, 0);
    bloom.rotation.x = 0.42;
    for (let j = 0; j < 6+i; j++) {
      const petal = node(bloom);
      petal.rotation.y = TAU*j/(6+i);
      orb(petal, colors[i], 0.092, 0, 0, 0.095, 'matte', 0.036, 0.055).rotation.z = 0.16+i*0.093;
    }
    orb(bloom, 0xffcf60, 0, 0.025, 0, 0.071, 'lit', 0.05, 0.071);
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.87, 40, 24, 0, TAU, 0, PI/2),
    new THREE.MeshStandardMaterial({ color: 0x97e7ff, transparent: true, opacity: 0.102,
      roughness: 0.12, metalness: 0.1, depthWrite: false }));
  k.put(p, dome, 0, 0.96, 0).scale.y = 1.26;
  k.shape(p, new THREE.TorusGeometry(0.87, 0.007, 5, 54, PI), 0x89dae2, 0, 0.96, 0, 'alloy').scale.y = 1.26;
  light(p, 0xffd997, 0, 1.73, 0.09, 1.23, 2.8);
  const fly = motion(node(p));
  orb(fly, 0x402633, 0, 0, -0.04, 0.044, 'matte', 0.039, 0.081);
  orb(fly, 0xbf752b, 0, 0, 0.021, 0.05);
  const wings = [];
  for (const s of [-1, 1]) {
    orb(fly, 0xcf3646, s*0.028, 0.008, 0.059, 0.026, 'alloy');
    const wing = motion(node(fly, s*0.019, 0.033, 0));
    const film = orb(wing, 0xe1faff, s*0.073, 0, -0.028, 0.098, 'lit', 0.011, 0.044);
    film.material = film.material.clone();
    film.material.transparent = true;
    film.material.opacity = 0.69;
    film.material.depthWrite = false;
    film.rotation.y = s*0.41;
    wings.push(wing);
    for (let j = -1; j <= 1; j++) link(fly, dark, v(0, 0, 0), v(0.061*s, -0.055, j*0.045), 0.005);
  }
  animate(t => {
    const a = t*1.25;
    fly.position.set(0.58*Math.sin(a), 1.44+0.042*Math.sin(a)+0.199*Math.cos(2*a)**2, 0.315*Math.sin(2*a));
    fly.rotation.y = Math.atan2(0.58*Math.cos(a), 0.63*Math.cos(2*a));
    wings[0].rotation.z = -0.48-0.74*Math.sin(79*t);
    wings[1].rotation.z = -wings[0].rotation.z;
  });
  const layers = [4, 7, 4].map((n, i) => Array.from({ length: n }, (_, j) => {
    const point = v((i-1)*0.61, 2.46+(j-(n-1)/2)*0.103, 0.067*Math.sin(j*4));
    orb(p, i === 1 ? violet : cyan, point.x, point.y, point.z, 0.037, 'lit');
    return point;
  }));
  for (let i = 0; i < 2; i++) layers[i].forEach((a, j) => {
    layers[i+1].forEach((b, n) => {
      link(p, 0x556397, a, b, 0.004, 'lit');
      if ((n+j)%4 === 0) {
        const pulse = motion(orb(p, 0xfffcbd, 0, 0, 0, 0.022, 'lit'));
        animate(t => pulse.position.lerpVectors(a, b, (t*1.56+j*0.31+n*0.15)%1));
      }
    });
  });
  glow(p, violet, 0, 2.46, 0, 1.03, 0.28);
  sign(p, ['16 PN → 800 KC → 32 CX · 200 Hz'], 0, 2.987, 0, 2.26, 0.234, cyan);
}

function theater(k) {
  const { station, node, box, drum, orb, panel, sign, light, glow, motion, animate } = k;
  const p = station('genesis_theater', 'GENESIS · STORY THEATER', -8.8, -17.2, 0, 3.46, 1.54, 0.82, gold, walnut, 1.74);
  const stage = node(p, 0, 0.82, -0.43);
  box(stage, 0x341627, 0, 1.071, -0.126, 3.25, 2.14, 0.19);
  box(stage, brass, 0, 1.071, 0, 2.07, 2.065, 0.067, 'alloy');
  const genesis = new THREE.TextureLoader().load('../assets/img/VISUAL NOVEL GAME GENERATOR HACKATHON PROJECT.png?v=2');
  panel(stage, genesis, 0, 1.071, 0.038, 2.014, 2.014);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const curtain = drum(stage, j%2 ? 0x941734 : 0xbd2947, side*(1.068+j*0.083), 1.083,
        0.114+0.043*Math.cos(j*3.14), 0.095, 2.081);
      curtain.rotation.z = -side*(6-j)*0.013;
    }
    box(stage, brass, side*1.324, 0.865, 0.125, 0.634, 0.089, 0.298, 'alloy');
    drum(stage, brass, side*1.643, 1.075, 0.135, 0.059, 2.15, 'alloy');
    orb(stage, gold, side*1.643, 2.18, 0.135, 0.101, 'lit');
    // Layered foreground flats rock on their own small pivots like paper puppets.
    const tree = motion(node(stage, side*0.88, 0.06, 0.42));
    box(tree, 0x231b32, 0, 0.229, 0, 0.043, 0.458, 0.034);
    for (let j = 0; j < 3; j++) k.shape(tree, new THREE.ConeGeometry(0.225-j*0.042, 0.32, 9),
      0x231b32, 0, 0.29+j*0.153, 0).scale.z = 0.19;
    animate(t => {
      tree.rotation.z = side*0.077*Math.sin(1.55*t+side);
      tree.position.y = 0.078+0.048*Math.cos(1.2*t+side);
    });
  }
  box(stage, 0x8c1731, 0, 2.15, 0.124, 3.35, 0.24, 0.31);
  for (let j = -4; j <= 4; j++) {
    orb(stage, 0xa21d3b, j*0.366, 2.078, 0.205, 0.239, 'matte', 0.139, 0.105);
    orb(stage, gold, j*0.366, 1.95, 0.24, 0.024, 'lit');
  }
  sign(stage, ['GENESIS'], 0, 2.165, 0.317, 1.39, 0.313, gold, '#481332');
  for (let i = 0; i < 15; i++) {
    const x = (i-7)*0.219;
    orb(p, 0xffda87, x, 0.903, 0.689, 0.054, 'lit');
    if (!(i%2)) glow(p, gold, x, 0.94, 0.689, 0.296);
  }
  drum(p, brass, 0, 1.008, 0.389, 0.066, 0.376, 'alloy');
  const lectern = node(p, 0, 1.226, 0.394);
  lectern.rotation.x = 0.38;
  box(lectern, walnut, 0, 0, 0, 0.729, 0.054, 0.454);
  for (const s of [-1, 1]) {
    const leaf = node(lectern, s*0.164, 0.086, 0);
    leaf.rotation.z = s*0.161;
    box(leaf, 0xffefbd, 0, 0, 0, 0.326, 0.06, 0.414, 'lit');
    for (let j = 0; j < 8; j++) box(leaf, walnut, 0, 0.031, j*0.04-0.14, 0.217+0.036*Math.sin(j*3), 0.003, 0.009);
  }
  glow(lectern, gold, 0, 0.12, 0, 0.72, 0.34);
  light(p, 0xffaf6c, 0, 1.47, 0.72, 2.6, 3.6);
}

function market(k) {
  const { station, node, box, drum, sign, motion, animate, person, collider, light } = k;
  const p = station('market_arcade', 'D-TRADE · TIMESTRAL', -3.6, -17.4, 0, 2.93, 1.38, 0.89, violet, dark, 1.67);
  const chart = node(p, 0, 1.74, -0.21);
  box(chart, 0x111632, 0, 0, -0.171, 2.61, 1.437, 0.151);
  for (let i = 0; i < 9; i++) box(chart, 0x38456a, 0, (i-4)*0.151, -0.083, 2.5, 0.006, 0.006, 'lit');
  for (let j = -7; j <= 7; j++) box(chart, 0x38456a, j*0.164, 0, -0.083, 0.006, 1.25, 0.006, 'lit');
  for (const s of [-1, 1]) {
    box(chart, violet, s*1.322, 0, 0, 0.037, 1.53, 0.081, 'lit');
    box(chart, cyan, 0, s*0.74, 0, 2.67, 0.035, 0.082, 'lit');
    box(chart, 0x403458, s*1.151, -0.788, 0, 0.15, 0.123, 0.186);
  }
  sign(chart, ['D-TRADE · TIMESTRAL 561 TRADES'], 0, 0.946, 0, 2.63, 0.281, violet);
  const price = (i, t) => (i-10)*0.026+0.157*Math.sin(i*0.77+t)+0.069*Math.sin(i*2.7-t*1.56);
  for (let i = 0; i < 21; i++) {
    const bar = motion(node(chart, (i-10)*0.117, 0, 0.128));
    const up = 0x55ffaf, down = 0xff526e;
    const body = box(bar, up, 0, 0, 0, 0.075, 0.17, 0.08, 'lit');
    const wick = box(bar, up, 0, 0, 0, 0.012, 0.31, 0.014, 'lit');
    // Per-candle materials keep color changes isolated from the green keyboard LEDs.
    body.material = body.material.clone();
    wick.material = body.material;
    motion(body);
    motion(wick);
    animate(t => {
      const open = price(i, t), close = price(i+1, t);
      bar.position.y = (open+close)/2;
      body.scale.y = Math.max(0.021, Math.abs(close-open));
      wick.scale.y = body.scale.y+0.102+0.046*Math.sin(t*1.7+i);
      body.material.color.set(close >= open ? up : down);
    });
  }
  const keys = node(p, 0, 0.961, 0.371);
  keys.rotation.x = 0.137;
  box(keys, 0x3d3656, 0, 0, 0, 2.55, 0.072, 0.426);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) {
    box(keys, i%5 ? 0x686585 : violet, (i-6.5)*0.093, 0.047, (j-1)*0.104, 0.083, 0.035, 0.093);
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    drum(keys, [mint, gold, violet][i], side*(0.795+i*0.155), 0.069, 0, 0.056, 0.071, 'lit');
  }
  light(p, 0x9776ff, 0, 1.77, 0.536, 2.88, 3.75);
  person(p, 'standing_watch', 'glasses', 1.036, 0.951, -2.46, 0x624e9a, cyan);
  collider(p, 1.036, 0.951, 0.85, 0.756);
}

function chessCorner(k) {
  const { station, node, box, drum, orb, ring, link, motion, animate, collider } = k;
  const p = station('chess_hobbies', '2050 RAPID · 99.9th PERCENTILE', -8.5, -8.2, PI/2, 1.98, 1.81, 0.799, gold, walnut, 1.018);
  const board = node(p, 0, 0.824, 0);
  const squarePos = (file, rank) => v(square(file), 0.052, -square(rank));
  box(board, brass, 0, 0, 0, 1.642, 0.055, 1.642, 'alloy');
  const square = n => (n-3.5)*0.193;
  for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) {
    box(board, (x+z)%2 === 0 ? 0xe2bc87 : 0x633423, square(x), 0.038, square(z), 0.193, 0.025, 0.193);
  }
  function piece(type, x, z, white) {
    const color = white ? 0xffe2ae : 0x352231;
    const g = motion(node(board));
    g.position.copy(squarePos(x, z));
    if (!white) g.rotation.y = PI;
    drum(g, color, 0, 0.024, 0, 0.071, 0.048);
    drum(g, brass, 0, 0.048, 0, 0.061, 0.012, 'alloy');
    const h = type === 'pawn' ? 0.067 : 0.119;
    drum(g, color, 0, 0.05+h/2, 0, 0.035, h);
    drum(g, color, 0, 0.054+h, 0, 0.055, 0.023);
    if (type === 'knight') {
      orb(g, color, 0, 0.157, 0, 0.048, 'matte', 0.106, 0.051).rotation.x = -0.27;
      orb(g, color, 0, 0.229, -0.043, 0.046, 'matte', 0.048, 0.085).rotation.x = -0.35;
      for (const s of [-1, 1]) {
        k.shape(g, new THREE.ConeGeometry(0.021, 0.074, 7), color, s*0.021, 0.279, -0.006);
        orb(g, brass, s*0.043, 0.239, -0.042, 0.009, 'alloy');
      }
    } else if (type === 'rook') {
      drum(g, color, 0, 0.191, 0, 0.062, 0.043);
      for (let j = 0; j < 4; j++) {
        const notch = node(g);
        notch.rotation.y = j*PI/2;
        box(notch, color, 0.043, 0.223, 0, 0.034, 0.036, 0.048);
      }
    } else {
      orb(g, color, 0, h+0.103, 0, 0.052, 'matte', type === 'bishop' ? 0.08 : 0.052, 0.052);
      if (type === 'king') {
        box(g, brass, 0, 0.297, 0, 0.022, 0.1, 0.022, 'alloy');
        box(g, brass, 0, 0.312, 0, 0.072, 0.025, 0.021, 'alloy');
      } else if (type === 'queen') {
        drum(g, brass, 0, 0.259, 0, 0.061, 0.025, 'alloy');
        orb(g, color, 0, 0.288, 0, 0.028);
      }
    }
    return g;
  }
  for (const side of [-1, 1]) {
    box(board, brass, side*0.9, 0.013, 0, 0.144, 0.076, 1.628, 'alloy');
    box(board, dark, side*0.9, 0.051, 0, 0.118, 0.002, 1.602);
  }

  const plaque = node(board, 0, 0.49, -0.891);
  plaque.rotation.x = -0.28;
  for (const side of [-1, 1]) drum(board, brass, side*0.63, 0.18, -0.87, 0.023, 0.41, 'alloy');
  box(plaque, brass, 0, 0, 0, 1.61, 0.433, 0.036, 'alloy');
  let display, shownPly;
  function showGame({ game, ply, totalPlies, lastSan }) {
    const me = `monkey_with_drip (${game.myRating})`;
    const rival = `${game.opponent} (${game.oppRating})`;
    const players = game.color === 'white' ? [me, rival] : [rival, me];
    const map = createCanvasSign([
      `${game.timeClass.toUpperCase()}  ·  Move ${ply}/${totalPlies}${lastSan ? '  ·  ' + lastSan : ''}`,
      players.join('  vs  '), game.opening
    ], { width: 1024, height: 264, bg: '#19192b', titleColor: '#ffc16a', subColor: '#fff0d8', border: '#d79946' });
    map.anisotropy = 4;
    if (!display) display = k.panel(plaque, map, 0, 0, 0.019, 1.58, 0.407);
    else {
      display.material.map.dispose();
      display.material.map = map;
    }
    shownPly = ply;
  }
  const replay = createChessReplay({ boardGroup: board, pieceFactory: piece, squarePos, onGameChange: showGame });
  animate((time, dt) => {
    replay.update(dt);
    const state = replay.getState();
    if (shownPly !== state.ply) showGame(state);
  });
  // Local -Z points into the west corner, away from the south doorway.
  const gym = node(p, 0, 0, -1.973);
  collider(p, 0, -1.973, 1.981, 1.522);
  box(gym, 0x191922, 0, 0.023, 0, 1.981, 0.046, 1.522);
  for (let j = 0; j < 20; j++) box(gym, 0x30303d, j*0.096-0.915, 0.047, 0, 0.017, 0.005, 1.391);
  const bag = motion(node(gym, -0.31, 4.36, -0.121));
  drum(gym, brass, -0.31, 4.351, -0.121, 0.135, 0.088, 'alloy');
  drum(bag, dark, 0, -0.804, 0, 0.022, 1.608, 'alloy');
  for (const s of [-1, 1]) link(bag, brass, v(0, -1.604, 0), v(s*0.231, -2.03, 0), 0.015, 'alloy');
  drum(bag, 0x181822, 0, -2.727, 0, 0.309, 1.466);
  for (const y of [-2.066, -3.386]) drum(bag, 0x852f36, 0, y, 0, 0.316, 0.082);
  k.sign(bag, ['MMA'], 0, -2.387, 0.311, 0.337, 0.17, gold);
  animate(t => { bag.rotation.z = 0.075*Math.sin(t*1.87); bag.rotation.x = 0.024*Math.cos(t*1.87); });
  for (const s of [-1, 1]) {
    const bell = node(gym, 0.558, 0.046, s*0.287);
    bell.rotation.y = 0.43;
    orb(bell, 0x474558, 0, 0.165, 0, 0.173, 'alloy', 0.159, 0.173);
    ring(bell, 0x54586a, 0, 0.351, 0, 0.118, 0.034, 'alloy');
    drum(bell, 0x252433, 0, 0.027, 0, 0.124, 0.054);
    orb(bell, s > 0 ? gold : mint, 0, 0.174, 0.165, 0.046, 'lit', 0.046, 0.012);
  }
  return replay;
}

export function buildFunProjectsRoom() {
  const kit = createRoomKit('fun_room', FUN_ROOM_EXHIBITS);
  posters(kit);
  comicStudio(kit);
  terrarium(kit);
  theater(kit);
  market(kit);
  const chessReplay = chessCorner(kit);
  return {
    ...kit.finish(),
    pickRandomChessGame: index => chessReplay.selectGame(index),
    getChessState: () => chessReplay.getState()
  };
}
