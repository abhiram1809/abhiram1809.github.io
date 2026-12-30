import * as THREE from '../vendor/three.module.min.js';
import { FUN_ROOM_EXHIBITS } from '../data/portfolio-data.js';
import { createCanvasSign } from './character-builder.js?v=2';
import { createChessReplay } from './chess-replay.js?v=3';
import { createRoomKit } from './room-main-projects.js?v=4';

const PI = Math.PI, TAU = 2*PI;
const mint = 0x63ffb1, violet = 0xbc8aff, gold = 0xffc16a, cyan = 0x64eaff;
const dark = 0x19192b, brass = 0xd79946, walnut = 0x703927;
const v = (x, y, z) => new THREE.Vector3(x, y, z);

function posters(k) {
  const { shell, node, box, artwork, sign } = k;
  const titles = ['NIGHT MOVES', 'WILD CIRCUITS', 'AFTER HOURS', 'STORY MODE'];
  const colors = [gold, mint, violet, 0xff8077];
  const pane = document.createElement('canvas');
  pane.width = pane.height = 64;
  const ctx = pane.getContext('2d');
  ctx.fillStyle = ctx.shadowColor = '#fff';
  ctx.shadowBlur = 10;
  for (const x of [22, 33]) ctx.fillRect(x, 24, 9, 16);
  const map = new THREE.CanvasTexture(pane);
  let apartment, celebration = 0;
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
        if (j%6 === 3) {
          const prize = !i && j === 9;
          const size = prize ? 0.16 : 0.085;
          const row = (3-(j+i)%3)%3;
          const panes = k.panel(frame, map, (x/w-0.5)*1.5+0.031,
            (0.5-(y+18+21*row)/h)*2.08, 0.044, size, size);
          panes.renderOrder = 1;
          panes.material.depthWrite = false;
          panes.material.blending = THREE.AdditiveBlending;
          panes.material.color.set(prize ? gold : colors[i]);
          if (prize) apartment = panes;
          else k.animate(t => {
            const wave = Math.sin(t*(0.53+j*0.013)+j*1.71+i*3);
            panes.material.opacity = 0.08+0.85*THREE.MathUtils.smoothstep(wave, 0.3, 0.64);
          });
        }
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
  k.animate((t, dt) => {
    celebration = Math.max(0, celebration-dt);
    apartment.visible = celebration > 0;
    apartment.material.opacity = Math.min(1, celebration)*(1.45+0.38*Math.sin(5*t));
  });
  return () => { celebration = 12; };
}

function paintComicBoard() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 1246;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  // Deterministic pseudo-random helper for ink hatching, stars, and Bristol paper grain.
  let seed = 281405;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Warm heavy Bristol illustration board substrate.
  ctx.fillStyle = '#f3eee1';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(110,96,74,0.032)' : 'rgba(255,252,244,0.06)';
    ctx.fillRect(rand() * W, rand() * H, 1 + rand() * 3, 1 + rand() * 2);
  }

  // Non-photo blue studio drafting margins, crop ticks, and page header.
  ctx.strokeStyle = 'rgba(92, 162, 198, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(44, 44, W - 88, H - 88);
  ctx.strokeStyle = 'rgba(92, 162, 198, 0.65)';
  for (const [cx, cy, dx, dy] of [[44, 44, -18, -18], [W - 44, 44, 18, -18], [44, H - 44, -18, 18], [W - 44, H - 44, 18, 18]]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx + dx, cy);
    ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + dy);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a6f8c';
  ctx.font = '700 22px ui-monospace, Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('GREEN LANTERN: AWAKENING', 68, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(58, 111, 140, 0.85)';
  ctx.font = '600 18px ui-monospace, Menlo, monospace';
  ctx.fillText('ISSUE #05  ·  PG. 14  ·  PENCILS & INKS', W - 68, 82);
  ctx.textAlign = 'left';
  ctx.fillText('INK: 0.3 TECH / BRUSH   ·   EMERALD WASH', 68, H - 58);
  ctx.textAlign = 'right';
  ctx.fillText('SECTOR 2814  ·  REV B', W - 68, H - 58);

  function hatch(x, y, w, h, step, angle, color, width = 1.6) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    const span = Math.hypot(w, h);
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(angle);
    for (let u = -span; u <= span; u += step) {
      ctx.beginPath();
      ctx.moveTo(u, -span);
      ctx.lineTo(u, span);
      ctx.stroke();
    }
    ctx.restore();
  }

  function caption(x, y, lines, bg = '#f5ecd2', fg = '#151c20', border = '#10161a', alignRight = false) {
    ctx.save();
    ctx.font = '700 18px Georgia, serif';
    const lineH = 24;
    const padX = 14, padY = 10;
    const maxW = Math.max(...lines.map(l => ctx.measureText(l).width));
    const bw = maxW + padX * 2, bh = lines.length * lineH + padY * 2 - 4;
    const bx = alignRight ? x - bw : x;
    ctx.fillStyle = 'rgba(8, 12, 16, 0.45)';
    ctx.fillRect(bx + 4, y + 4, bw, bh);
    ctx.fillStyle = bg;
    ctx.fillRect(bx, y, bw, bh);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, y, bw, bh);
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((line, idx) => ctx.fillText(line, bx + padX, y + padY + idx * lineH));
    ctx.restore();
  }

  function withPanel(x, y, w, h, draw) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    draw(x, y, w, h);
    ctx.restore();
    // Crisp hand-inked outer panel frame.
    ctx.strokeStyle = '#10161a';
    ctx.lineWidth = 6;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = '#1f2b30';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6);
  }

  // PANEL 1 (Top-Left): Atmospheric establishing shot — emerald meteor descending over Coast City desert.
  withPanel(68, 118, 820, 492, (x, y, w, h) => {
    const sky = ctx.createLinearGradient(x, y, x, y + h * 0.78);
    sky.addColorStop(0, '#070e18');
    sky.addColorStop(0.55, '#102232');
    sky.addColorStop(1, '#1a3a43');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Subtle night stars.
    for (let i = 0; i < 65; i++) {
      const sx = x + rand() * w, sy = y + rand() * h * 0.56;
      const r = 0.7 + rand() * 1.6;
      ctx.fillStyle = `rgba(220, 238, 255, ${0.25 + rand() * 0.65})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, TAU);
      ctx.fill();
    }

    // Layered dark nocturnal cloud bands.
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = `rgba(11, 22, 34, ${0.42 + c * 0.1})`;
      ctx.beginPath();
      const cy = y + 95 + c * 52;
      ctx.moveTo(x - 20, cy + 40);
      ctx.bezierCurveTo(x + w * 0.25, cy - 28, x + w * 0.62, cy + 32, x + w + 20, cy - 12);
      ctx.lineTo(x + w + 20, cy + 56);
      ctx.lineTo(x - 20, cy + 56);
      ctx.closePath();
      ctx.fill();
    }

    // Impact glow over the distant desert ridge.
    const impactX = x + w * 0.77, impactY = y + h * 0.68;
    const bloom = ctx.createRadialGradient(impactX, impactY, 8, impactX, impactY, 260);
    bloom.addColorStop(0, 'rgba(182, 255, 210, 0.92)');
    bloom.addColorStop(0.24, 'rgba(54, 218, 146, 0.52)');
    bloom.addColorStop(0.65, 'rgba(16, 110, 88, 0.18)');
    bloom.addColorStop(1, 'rgba(10, 28, 36, 0)');
    ctx.fillStyle = bloom;
    ctx.fillRect(x, y, w, h);

    // Diagonal meteor trajectory with atmospheric wake & ember trail.
    const startX = x + w * 0.14, startY = y + h * 0.08;
    const wake = ctx.createLinearGradient(startX, startY, impactX, impactY);
    wake.addColorStop(0, 'rgba(90, 230, 165, 0)');
    wake.addColorStop(0.6, 'rgba(96, 245, 178, 0.45)');
    wake.addColorStop(1, 'rgba(225, 255, 235, 0.95)');
    ctx.strokeStyle = wake;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(x + w * 0.48, y + h * 0.34, impactX, impactY);
    ctx.stroke();
    ctx.strokeStyle = '#e7ffef';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.34, y + h * 0.24);
    ctx.quadraticCurveTo(x + w * 0.58, y + h * 0.44, impactX, impactY);
    ctx.stroke();

    // Distant Coast City skyline silhouette along far left horizon.
    ctx.fillStyle = '#0c1824';
    const towers = [[30, 42, 22], [58, 68, 28], [92, 52, 20], [118, 92, 30], [154, 62, 24], [184, 78, 26], [216, 44, 22]];
    const horizonY = y + h * 0.72;
    for (const [bx, bh, bw] of towers) {
      ctx.fillRect(x + bx, horizonY - bh, bw, bh + 40);
      ctx.fillStyle = 'rgba(245, 212, 138, 0.45)';
      for (let wy = horizonY - bh + 8; wy < horizonY - 8; wy += 11) {
        if ((bx + wy) % 3 !== 0) ctx.fillRect(x + bx + 5, wy, bw - 10, 3);
      }
      ctx.fillStyle = '#0c1824';
    }

    // Midground desert mesas with emerald rim-lit top edges.
    ctx.fillStyle = '#11222a';
    ctx.beginPath();
    ctx.moveTo(x, horizonY + 12);
    ctx.lineTo(x + 250, horizonY - 6);
    ctx.lineTo(x + 360, horizonY - 38);
    ctx.lineTo(x + 510, horizonY - 26);
    ctx.lineTo(x + 625, horizonY - 12);
    ctx.lineTo(x + 715, horizonY - 46);
    ctx.lineTo(x + w, horizonY - 20);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(116, 245, 182, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x + 480, horizonY - 26);
    ctx.lineTo(x + 625, horizonY - 12);
    ctx.lineTo(x + 715, horizonY - 46);
    ctx.lineTo(x + w, horizonY - 20);
    ctx.stroke();

    // Dark inked foreground canyon ridge + pen cross-hatching.
    ctx.fillStyle = '#091015';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.78);
    ctx.lineTo(x + 175, y + h * 0.74);
    ctx.lineTo(x + 310, y + h * 0.86);
    ctx.lineTo(x + 540, y + h * 0.83);
    ctx.lineTo(x + 710, y + h * 0.92);
    ctx.lineTo(x + w, y + h * 0.82);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
    hatch(x, y + h * 0.74, w, h * 0.26, 11, -0.58, 'rgba(42, 84, 78, 0.26)', 1.4);

    caption(x + 18, y + 18, ['SECTOR 2814 — COAST CITY OUTSKIRTS.']);
    caption(x + w - 18, y + h - 56, ['SOMETHING FELL OUT OF THE DARK.'], '#f5ecd2', '#151c20', '#10161a', true);
  });

  // PANEL 2 (Top-Right): Tight noir close-up — reaching hand approaching the hovering emerald ring.
  withPanel(912, 118, 556, 492, (x, y, w, h) => {
    const bg = ctx.createLinearGradient(x, y, x + w, y + h);
    bg.addColorStop(0, '#070c11');
    bg.addColorStop(0.6, '#0b191d');
    bg.addColorStop(1, '#102926');
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    hatch(x, y, w, h, 14, 0.24, 'rgba(22, 56, 52, 0.22)', 1.2);

    // Soft layered emerald light radiating from the hovering ring.
    const rx = x + w * 0.67, ry = y + h * 0.43;
    const halo = ctx.createRadialGradient(rx, ry, 6, rx, ry, 210);
    halo.addColorStop(0, 'rgba(210, 255, 226, 0.92)');
    halo.addColorStop(0.18, 'rgba(72, 238, 162, 0.56)');
    halo.addColorStop(0.5, 'rgba(20, 128, 92, 0.22)');
    halo.addColorStop(1, 'rgba(7, 16, 20, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x, y, w, h);

    // Subtle swirling energy tendrils drifting toward the fingertips.
    ctx.strokeStyle = 'rgba(130, 255, 198, 0.52)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rx - 22, ry + 14);
    ctx.bezierCurveTo(rx - 70, ry + 34, rx - 95, ry + 95, x + w * 0.42, y + h * 0.66);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 255, 218, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx - 14, ry - 18);
    ctx.bezierCurveTo(rx - 82, ry - 20, rx - 115, ry + 55, x + w * 0.36, y + h * 0.56);
    ctx.stroke();

    // Sculpted emerald power ring (tilted band + lantern insignia face).
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(-0.34);
    // Metallic band.
    ctx.strokeStyle = '#1d7e58';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.ellipse(0, 10, 32, 20, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#9dffcb';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 8, 32, 20, 0, PI * 1.1, PI * 1.95);
    ctx.stroke();
    // Faceted lantern emblem face.
    ctx.fillStyle = '#0c4e38';
    ctx.beginPath();
    ctx.arc(0, -10, 24, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#d4ffe6';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    // Lantern glyph inside the ring face.
    ctx.strokeStyle = '#e8fff2';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -10, 9.5, 0, TAU);
    ctx.moveTo(-11, -21); ctx.lineTo(11, -21);
    ctx.moveTo(-11, 1); ctx.lineTo(11, 1);
    ctx.stroke();
    ctx.restore();

    // Dramatic inked reaching hand silhouette from lower-left with emerald rim highlights.
    ctx.save();
    ctx.fillStyle = '#080e12';
    ctx.strokeStyle = '#7effc4';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    // Forearm & wrist entering from bottom-left.
    ctx.moveTo(x - 20, y + h + 20);
    ctx.lineTo(x + 74, y + h * 0.72);
    // Thumb reaching upward.
    ctx.quadraticCurveTo(x + 118, y + h * 0.56, x + 162, y + h * 0.49);
    ctx.quadraticCurveTo(x + 184, y + h * 0.48, x + 180, y + h * 0.54);
    ctx.lineTo(x + 148, y + h * 0.62);
    // Index finger reaching closest to the ring.
    ctx.lineTo(x + 258, y + h * 0.53);
    ctx.quadraticCurveTo(x + 280, y + h * 0.52, x + 276, y + h * 0.58);
    ctx.lineTo(x + 202, y + h * 0.66);
    // Middle finger.
    ctx.lineTo(x + 284, y + h * 0.64);
    ctx.quadraticCurveTo(x + 302, y + h * 0.65, x + 295, y + h * 0.71);
    ctx.lineTo(x + 212, y + h * 0.73);
    // Ring finger.
    ctx.lineTo(x + 266, y + h * 0.75);
    ctx.quadraticCurveTo(x + 280, y + h * 0.78, x + 271, y + h * 0.82);
    ctx.lineTo(x + 198, y + h * 0.81);
    // Little finger & heel of palm back down-left.
    ctx.lineTo(x + 234, y + h * 0.86);
    ctx.quadraticCurveTo(x + 242, y + h * 0.90, x + 226, y + h * 0.92);
    ctx.lineTo(x + 135, y + h * 0.92);
    ctx.lineTo(x + 86, y + h + 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp dark interior shadow lines across palm knuckles.
    ctx.strokeStyle = 'rgba(72, 210, 150, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 138, y + h * 0.67); ctx.quadraticCurveTo(x + 178, y + h * 0.70, x + 192, y + h * 0.78);
    ctx.moveTo(x + 105, y + h * 0.78); ctx.quadraticCurveTo(x + 145, y + h * 0.82, x + 165, y + h * 0.89);
    ctx.stroke();
    ctx.restore();

    caption(x + 18, y + 18, ['"YOU HAVE THE ABILITY', 'TO OVERCOME GREAT FEAR."'], '#0c2420', '#c8ffe0', '#4ae39e');
  });

  // PANEL 3 (Bottom-Left): Low-angle heroic silhouette — raising the ringed fist beside the Power Battery.
  withPanel(68, 636, 580, 526, (x, y, w, h) => {
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#070f1a');
    sky.addColorStop(0.55, '#0d232b');
    sky.addColorStop(1, '#14443b');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);

    // Dramatic angled storm clouds.
    ctx.fillStyle = 'rgba(8, 16, 26, 0.62)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.ellipse(x + 90 + i * 115, y + 95 + (i % 2) * 44, 140, 32, -0.22, 0, TAU);
      ctx.fill();
    }

    // Power battery glow on the lower-left outcrop + raised fist aura on upper-right.
    const lx = x + 145, ly = y + h * 0.75;
    const fx = x + 374, fy = y + h * 0.34;
    for (const [gx, gy, gr, alpha] of [[lx, ly, 195, 0.62], [fx, fy, 175, 0.72]]) {
      const g = ctx.createRadialGradient(gx, gy, 6, gx, gy, gr);
      g.addColorStop(0, `rgba(218, 255, 232, ${alpha})`);
      g.addColorStop(0.28, `rgba(60, 230, 152, ${alpha * 0.65})`);
      g.addColorStop(1, 'rgba(10, 34, 30, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    }

    // Silhouette of the Emerald Power Battery resting on the rock ledge.
    ctx.save();
    ctx.translate(lx, ly);
    ctx.fillStyle = '#091416';
    ctx.strokeStyle = '#6cf4b4';
    ctx.lineWidth = 2.6;
    ctx.fillRect(-36, -54, 72, 16);
    ctx.fillRect(-38, 38, 76, 16);
    ctx.fillRect(-26, -38, 52, 76);
    ctx.strokeRect(-26, -38, 52, 76);
    ctx.fillStyle = '#c9ffe0';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#0c3f30';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, TAU);
    ctx.stroke();
    ctx.restore();

    // Heroic waist-up silhouette with raised ringed fist.
    ctx.save();
    ctx.fillStyle = '#070d12';
    ctx.beginPath();
    // Torso & broad shoulders.
    ctx.moveTo(x + 215, y + h);
    ctx.lineTo(x + 242, y + h * 0.56);
    ctx.quadraticCurveTo(x + 258, y + h * 0.48, x + 318, y + h * 0.47);
    // Raised right arm leading up to clenched fist.
    ctx.lineTo(x + 356, y + h * 0.44);
    ctx.lineTo(x + 360, y + h * 0.35);
    ctx.quadraticCurveTo(x + 362, y + h * 0.30, x + 382, y + h * 0.30);
    ctx.quadraticCurveTo(x + 402, y + h * 0.31, x + 401, y + h * 0.37);
    ctx.lineTo(x + 408, y + h * 0.49);
    ctx.quadraticCurveTo(x + 422, y + h * 0.54, x + 412, y + h * 0.62);
    ctx.lineTo(x + 426, y + h);
    ctx.closePath();
    ctx.fill();

    // Head in dramatic three-quarter profile.
    ctx.beginPath();
    ctx.ellipse(x + 310, y + h * 0.38, 34, 42, -0.08, 0, TAU);
    ctx.fill();
    // Sharp emerald rim light along face, shoulder, and raised forearm.
    ctx.strokeStyle = '#85ffc6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 244, y + h * 0.56);
    ctx.quadraticCurveTo(x + 260, y + h * 0.48, x + 292, y + h * 0.47);
    ctx.moveTo(x + 332, y + h * 0.34);
    ctx.quadraticCurveTo(x + 345, y + h * 0.39, x + 335, y + h * 0.45);
    ctx.moveTo(x + 360, y + h * 0.35);
    ctx.lineTo(x + 356, y + h * 0.45);
    ctx.stroke();

    // Glowing eye slit of the domino mask & emerald chest insignia.
    ctx.fillStyle = '#d7ffea';
    ctx.beginPath();
    ctx.moveTo(x + 315, y + h * 0.365);
    ctx.lineTo(x + 334, y + h * 0.360);
    ctx.lineTo(x + 329, y + h * 0.374);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#6bffb8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 326, y + h * 0.61, 20, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 326, y + h * 0.61, 8, 0, TAU);
    ctx.moveTo(x + 315, y + h * 0.588); ctx.lineTo(x + 337, y + h * 0.588);
    ctx.moveTo(x + 315, y + h * 0.632); ctx.lineTo(x + 337, y + h * 0.632);
    ctx.stroke();

    // Focused gleam on the ringed fist.
    ctx.fillStyle = '#effff5';
    ctx.beginPath();
    ctx.arc(fx, fy, 9, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Rising subtle emerald embers/sparks.
    for (let i = 0; i < 24; i++) {
      const ex = x + 90 + rand() * 380, ey = y + 120 + rand() * 340;
      ctx.fillStyle = `rgba(165, 255, 212, ${0.35 + rand() * 0.55})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + rand() * 2.5, 0, TAU);
      ctx.fill();
    }

    // Foreground rock ledge silhouette.
    ctx.fillStyle = '#060a0d';
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.85);
    ctx.lineTo(x + 215, y + h * 0.82);
    ctx.lineTo(x + 255, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    caption(x + 18, y + 18, ['"IN BRIGHTEST DAY,']);
    caption(x + w - 18, y + h - 56, ['IN BLACKEST NIGHT."'], '#f5ecd2', '#151c20', '#10161a', true);
  });

  // PANEL 4 (Bottom-Right): Dynamic diagonal flight splash — half-inked, half non-photo blue pencil in progress!
  withPanel(672, 636, 796, 526, (x, y, w, h) => {
    // Base raw cream Bristol paper for the unfinished right portion of the panel.
    ctx.fillStyle = '#f5f0e3';
    ctx.fillRect(x, y, w, h);

    // Vanishing point for steep worm's-eye city perspective.
    const vpX = x + w * 0.48, vpY = y + h * 0.24;

    // Non-photo blue pencil perspective grid & rough flight-arc construction lines across the unfinished half.
    ctx.save();
    ctx.strokeStyle = 'rgba(84, 156, 198, 0.52)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= 14; i++) {
      const gx = x + (w * i) / 14;
      ctx.beginPath();
      ctx.moveTo(vpX, vpY);
      ctx.lineTo(gx, y + h + 20);
      ctx.stroke();
    }
    for (let j = 0; j < 6; j++) {
      ctx.beginPath();
      ctx.moveTo(vpX, vpY);
      ctx.lineTo(x + w + 20, y + 70 + j * 85);
      ctx.stroke();
    }
    // Blue-pencil gesture arcs for the hero's soaring trajectory and right-side towers.
    ctx.strokeStyle = 'rgba(70, 144, 192, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.moveTo(x + 90, y + h - 30);
    ctx.quadraticCurveTo(x + w * 0.46, y + h * 0.54, x + w * 0.84, y + h * 0.22);
    ctx.stroke();
    ctx.setLineDash([]);
    // Sketchy blue-pencil skyscraper outlines on the right side.
    const rightTowers = [
      [[x + 490, y + h], [x + 480, y + 235], [x + 585, y + 185], [x + 610, y + h]],
      [[x + 625, y + h], [x + 610, y + 130], [x + 735, y + 92], [x + 768, y + h]],
    ];
    for (const poly of rightTowers) {
      ctx.beginPath();
      poly.forEach(([px, py], idx) => (idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.stroke();
    }
    // Rough blue-pencil figure construction circles along upper-right flight path.
    ctx.beginPath();
    ctx.ellipse(x + w * 0.67, y + h * 0.34, 24, 16, -0.58, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.61, y + h * 0.40);
    ctx.lineTo(x + w * 0.74, y + h * 0.27);
    ctx.stroke();
    ctx.restore();

    // Irregular diagonal ink-completion mask covering the left ~58% of Panel 4.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w * 0.63, y);
    ctx.lineTo(x + w * 0.58, y + h * 0.26);
    ctx.lineTo(x + w * 0.53, y + h * 0.52);
    ctx.lineTo(x + w * 0.46, y + h * 0.78);
    ctx.lineTo(x + w * 0.41, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.clip();

    // Deep night sky wash in the inked portion.
    const night = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
    night.addColorStop(0, '#091320');
    night.addColorStop(0.55, '#102835');
    night.addColorStop(1, '#164642');
    ctx.fillStyle = night;
    ctx.fillRect(x, y, w, h);

    // Sweeping emerald flight ribbon cutting diagonally upward between towers.
    const trail = ctx.createLinearGradient(x + 70, y + h - 20, x + w * 0.62, y + 120);
    trail.addColorStop(0, 'rgba(32, 168, 118, 0.22)');
    trail.addColorStop(0.55, 'rgba(84, 242, 174, 0.85)');
    trail.addColorStop(1, 'rgba(220, 255, 236, 0.96)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x + 52, y + h);
    ctx.quadraticCurveTo(x + 280, y + h * 0.62, x + w * 0.64, y + h * 0.26);
    ctx.lineTo(x + w * 0.66, y + h * 0.31);
    ctx.quadraticCurveTo(x + 315, y + h * 0.68, x + 132, y + h);
    ctx.closePath();
    ctx.fill();

    // Inked worm's-eye skyscrapers on the left side with lit architectural windows.
    const leftTowers = [
      { pts: [[x - 8, y + h], [x + 12, y + 128], [x + 148, y + 188], [x + 132, y + h]], winX: [36, 68, 100], winY: [210, 470] },
      { pts: [[x + 168, y + h], [x + 188, y + 258], [x + 305, y + 302], [x + 292, y + h]], winX: [204, 236, 266], winY: [315, 480] },
    ];
    for (const t of leftTowers) {
      ctx.fillStyle = '#091016';
      ctx.beginPath();
      t.pts.forEach(([px, py], idx) => (idx ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#62ebb0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(t.pts[1][0], t.pts[1][1]);
      ctx.lineTo(t.pts[2][0], t.pts[2][1]);
      ctx.lineTo(t.pts[3][0], t.pts[3][1]);
      ctx.stroke();
      ctx.fillStyle = 'rgba(248, 224, 152, 0.55)';
      for (const wx of t.winX) {
        for (let wy = t.winY[0]; wy < t.winY[1]; wy += 24) {
          if ((wx + wy) % 5 !== 0) ctx.fillRect(x + wx, y + wy, 14, 10);
        }
      }
    }
    hatch(x, y + 150, 320, h - 150, 10, -0.7, 'rgba(30, 68, 66, 0.25)', 1.2);
    ctx.restore();

    // Partially inked soaring Lantern silhouette right across the ink/pencil boundary!
    ctx.save();
    ctx.translate(x + w * 0.57, y + h * 0.36);
    ctx.rotate(-0.62);
    // Inked torso & outstretched leading arm.
    ctx.fillStyle = '#0b141a';
    ctx.beginPath();
    ctx.moveTo(-48, 6);
    ctx.lineTo(28, -10);
    ctx.lineTo(74, -14);
    ctx.lineTo(76, -4);
    ctx.lineTo(28, 8);
    ctx.lineTo(-42, 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(24, -14, 11, 0, TAU);
    ctx.fill();
    // Crisp emerald rim & beacon ring at the leading fist.
    ctx.strokeStyle = '#7effc4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-40, 22); ctx.lineTo(28, 8); ctx.lineTo(74, -4);
    ctx.stroke();
    ctx.fillStyle = '#d9ffea';
    ctx.beginPath();
    ctx.arc(76, -9, 6.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Crisp unfinished black ink contour strokes starting onto the right-side penciled tower.
    ctx.strokeStyle = '#12181c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x + 480, y + 235);
    ctx.lineTo(x + 585, y + 185);
    ctx.lineTo(x + 596, y + 340);
    ctx.moveTo(x + 610, y + 130);
    ctx.lineTo(x + 695, y + 104);
    ctx.stroke();

    // Small artist's pencil note in the unfinished lower-right corner.
    ctx.fillStyle = '#3b7394';
    ctx.font = 'italic 600 17px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText('WIP — FINAL INKS & WASH', x + w - 20, y + h - 24);
    ctx.textAlign = 'left';

    caption(x + 18, y + 18, ['A NEW LIGHT RISES OVER COAST CITY.']);
  });

  // Four semi-translucent masking-tape strips holding the Bristol board corners to the drafting table.
  for (const [tx, ty, rot] of [[56, 56, -0.78], [W - 56, 56, 0.78], [56, H - 56, 0.78], [W - 56, H - 56, -0.78]]) {
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillStyle = 'rgba(232, 218, 178, 0.78)';
    ctx.fillRect(-52, -14, 104, 28);
    ctx.strokeStyle = 'rgba(176, 158, 118, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-52, -14, 104, 28);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Panel-local paths follow the blue construction lines on the original Bristol.
function liveInk(k, board) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 350;
  const ctx = canvas.getContext('2d');
  ctx.scale(512/796, 350/526);
  ctx.lineCap = ctx.lineJoin = 'round';
  const map = new THREE.CanvasTexture(canvas);
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const sx = 1.48/1536, sy = 1.2/1246;
  const ink = k.panel(board, map, (672+398-768)*sx, (623-636-263)*sy, 0.047, 796*sx, 526*sy);
  ink.material.depthWrite = false;
  ink.renderOrder = 2;
  const paths = [
    ['M480 235 L488 470', 236],
    ['M596 340 L606 470', 131],
    ['M624 470 L610 130', 341],
    ['M695 104 L735 92 L764 470', 422],
    ['M643 143 L716 121 L741 455', 412],
    ['M500 251 L565 222 L581 455', 306],
    ['M427 241 Q546 183 669 116', 277],
    ['M510 138 Q602 81 749 45', 259]
  ].map(([d, length]) => [new Path2D(d), length]);
  let accumDt = 0, last = 0;
  function drawInk(t, dt) {
    const phase = t%16;
    // Keep the faded texture hidden until the first upload of the next pass.
    ink.material.opacity = phase < 0.08 ? 0 : 1-THREE.MathUtils.smoothstep(phase, 14.2, 15.9);
    accumDt += dt;
    if (accumDt < 0.07) return false;
    accumDt %= 0.07;
    const pen = Math.min(paths.length, phase/1.5);
    if (pen === last) return false;
    ctx.clearRect(0, 0, 796, 526);
    for (let i = 0; i < pen; i++) {
      const [path, length] = paths[i];
      const distance = Math.min(1, pen-i)*length;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#10171d';
      ctx.setLineDash([length, length]);
      ctx.lineDashOffset = length-distance;
      ctx.stroke(path);
      if (pen-i < 1) {
        ctx.setLineDash([38, length+38]);
        ctx.lineDashOffset = 38-distance;
        ctx.lineWidth = 9;
        ctx.strokeStyle = '#00ec9277';
        ctx.stroke(path);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#aaffdb';
        ctx.stroke(path);
      }
    }
    map.needsUpdate = true;
    const completed = Math.floor(pen) > Math.floor(last);
    last = pen;
    return completed;
  }
  return { ink, drawInk };
}

function magnifier(k, board, paper, grid, ink) {
  const loupe = k.motion(k.node(board));
  const rest = board.worldToLocal(board.parent.localToWorld(v(-1.17, 0.793, -0.08)));
  const target = v(0.515, -0.19, 0.092), radius = 0.15;
  k.ring(loupe, brass, 0, 0, 0, radius, 0.018, 'alloy');
  k.ring(loupe, gold, 0, 0, 0.013, radius, 0.006, 'alloy');
  k.drum(loupe, brass, 0, -0.19, 0, 0.026, 0.09, 'alloy');
  k.drum(loupe, walnut, 0, -0.31, 0, 0.027, 0.16);
  for (const y of [-0.23, -0.39]) k.drum(loupe, brass, 0, y, 0, 0.031, 0.022, 'alloy');
  const glass = new THREE.Mesh(new THREE.CircleGeometry(radius, 48),
    new THREE.MeshBasicMaterial({ color: 0x9deeff, transparent: true, opacity: 0.19, depthWrite: false }));
  glass.renderOrder = 6;
  loupe.add(glass);
  k.shape(loupe, new THREE.TorusGeometry(0.115, 0.003, 5, 20, 0.73), 0xeaffff,
    0, 0, 0.008, 'lit').rotation.z = 1.75;

  // Sample the existing page layers directly, including the animated ink texture.
  const layers = [paper, grid, ink].map((source, i) => {
    const geo = glass.geometry.clone();
    const { uv, position } = geo.attributes;
    for (let n = 0; n < uv.count; n++) {
      uv.setXY(n, 0.5+(target.x-source.position.x+position.getX(n)/2.2)/source.scale.x,
        0.5+(target.y-source.position.y+position.getY(n)/2.2)/source.scale.y);
    }
    const lens = new THREE.Mesh(geo, source.material.clone());
    lens.material.transparent = true;
    lens.material.depthWrite = false;
    lens.renderOrder = 3+i;
    loupe.add(lens);
    return { lens, source };
  });
  let active = false, travel = 0;
  k.animate((t, dt) => {
    travel = THREE.MathUtils.clamp(travel+(active ? 1 : -1)*dt*1.55, 0, 1);
    const f = THREE.MathUtils.smoothstep(travel, 0, 1);
    loupe.position.lerpVectors(rest, target, f);
    loupe.position.z += 0.18*Math.sin(PI*f);
    loupe.rotation.x = -0.28*(1-f);
    const zoom = THREE.MathUtils.smoothstep(f, 0.86, 1);
    glass.material.opacity = 0.19-0.16*zoom;
    for (const { lens, source } of layers) {
      lens.visible = zoom > 0 && source.visible;
      lens.material.color.copy(source.material.color);
      lens.material.opacity = zoom*source.material.opacity;
    }
  });
  return { toggleLoupe: () => active = !active, getLoupeActive: () => active };
}

function comicStudio(k) {
  const { station, node, box, drum, orb, ring, motion, sign, panel, animate, glow, person, collider, light } = k;
  const p = station('lantern_comic', 'GREEN LANTERN · AWAKENING', -8.8, -11.5, PI/2, 2.74, 1.46, 0.765, mint);
  const board = node(p, -0.18, 0.978, -0.042);
  // Tilt the drafting board toward the artist seated at z = -0.94 (facing +Z), with the page right-side-up for them.
  board.rotation.order = 'YXZ';
  board.rotation.set(-(PI/2 - 0.28), PI, 0);
  box(board, dark, 0, 0, 0, 1.59, 1.31, 0.067);
  const rim = motion(box(board, mint, 0, 0, 0.036, 1.53, 1.25, 0.012, 'lit'));
  rim.material = rim.material.clone();
  const paper = panel(board, paintComicBoard(), 0, 0, 0.045, 1.48, 1.2);
  paper.material.transparent = false;
  const { ink, drawInk } = liveInk(k, board);
  const grid = k.artwork(board, 0, 0, 0.046, 1.48, 1.2, (ctx, w, h) => {
    ctx.fillStyle = '#009ad91a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1172b64d';
    for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, x%80 ? 1 : 2, h);
    for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, y%80 ? 1 : 2);
  });
  grid.material.depthWrite = false;
  grid.renderOrder = 1;
  const loupe = magnifier(k, board, paper, grid, ink);
  const lever = motion(node(p, -1.16, 0.81, 0.61));
  box(p, dark, -1.16, 0.785, 0.61, 0.31, 0.04, 0.16);
  drum(lever, brass, 0, 0.062, 0, 0.018, 0.124, 'alloy');
  orb(lever, gold, 0, 0.129, 0, 0.036, 'alloy');
  for (let i = -1; i <= 1; i++) drum(p, [gold, cyan, mint][i+1], -1.16+i*0.104, 0.807, 0.658, 0.013, 0.008, 'lit');
  // Drafting easel support props tucked cleanly under the raised (+Z) side of the tilted light table.
  for (const sx of [-0.56, 0.56]) {
    box(p, walnut, -0.18 + sx, 0.915, 0.39, 0.055, 0.3, 0.055).rotation.x = -0.18;
    box(p, brass, -0.18 + sx, 0.785, 0.39, 0.08, 0.04, 0.14, 'alloy');
  }
  box(p, dark, -0.18, 0.87, 0.37, 1.18, 0.045, 0.045);
  let topIssue, noteOpen = false, slide = 0;
  for (let i = 0; i < 5; i++) {
    const issue = node(p, 0.949, 0.79+i*0.043, -0.08);
    issue.rotation.y = 0.05*Math.sin(i*7);
    box(issue, i%2 ? 0x245557 : 0x4c3073, 0, 0, 0, 0.54, 0.042, 0.73);
    box(issue, 0xe9ceab, 0.008, 0, 0.004, 0.54, 0.026, 0.738);
    if (i === 4) {
      topIssue = motion(issue);
      sign(issue, ['GREEN LANTERN', 'AWAKENING', 'ISSUE 05'], 0, 0.023, 0, 0.5, 0.69, mint, '#0f4637')
        .rotation.x = -PI/2;
    }
  }
  const note = k.artwork(p, 0.949, 0.941, -0.221, 0.474, 0.362, (ctx, w, h) => {
    ctx.fillStyle = '#ffec98';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f5d56c';
    ctx.fillRect(0, 0, w, 70);
    ctx.rotate(-0.027);
    ['ISSUE 05 NOTE:', 'Keep Panel 4', 'half-penciled —', 'ink the skyline last!', '— A.S.'].forEach((line, i) => {
      ctx.fillStyle = i ? '#223b64' : '#a13830';
      ctx.font = 'italic bold 66px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
      ctx.fillText(line, i === 4 ? 450 : 42, 135+i*98, i === 4 ? 250 : 665);
    });
    ctx.strokeStyle = '#a13830';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(42, 155);
    ctx.quadraticCurveTo(300, 143, 558, 152);
    ctx.stroke();
  });
  note.rotation.set(-PI/2, 0, -0.045);
  note.material.transparent = false;
  animate((t, dt) => {
    slide = THREE.MathUtils.clamp(slide+(noteOpen ? 1 : -1)*dt*1.8, 0, 1);
    const f = THREE.MathUtils.smoothstep(slide, 0, 1);
    topIssue.position.z = -0.08+0.43*f;
    topIssue.position.y = 0.963+0.023*Math.sin(PI*f);
    topIssue.rotation.y = 0.014-0.075*f;
  });
  for (const x of [0.84, 1.12]) {
    drum(p, dark, x, 0.883, -0.59, 0.101, 0.236);
    drum(p, brass, x, 0.994, -0.59, 0.106, 0.037, 'alloy');
    for (let j = 0; j < 4; j++) {
      const marker = drum(p, [mint, violet, gold, 0xff7268][j], x+(j-1.5)*0.035,
        1.046+j*0.021, -0.59+0.024*Math.sin(j), 0.016, 0.26);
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
  const aura = glow(cell, mint, 0, 0, 0, 1.54, 0.68);
  const battery = light(p, 0x41ffa1, 0.23, 1.68, 0.09, 2.3, 3.8);
  const lamp = light(board, 0xffdfae, 0, 0, 0.28, 0.48, 1.65);
  let mode, flash = 0;
  function setLightTableMode(next) {
    const i = ['full', 'pencils', 'wash'].indexOf(next);
    if (i < 0) return;
    mode = next;
    lever.rotation.z = (1-i)*0.78;
    grid.visible = i === 1;
    paper.material.color.set([0xfffcf5, 0xc6f4ff, 0x91ffcc][i]);
    rim.material.color.set([mint, cyan, 0x00ff87][i]);
    lamp.color.set([0xffdfae, cyan, 0x16ff96][i]);
    lamp.intensity = [0.48, 1.3, 1.1][i];
  }
  setLightTableMode('full');
  const band = motion(node(p));
  ring(band, brass, 0, 0, 0, 0.093, 0.023, 'alloy');
  orb(band, mint, 0, 0.1, 0, 0.065, 'lit', 0.042, 0.062);
  glow(band, mint, 0, 0.113, 0, 0.36);
  const moteColors = [new THREE.Color(0xd5ffc2), new THREE.Color(mint)];
  const moteMaterials = moteColors.map(color => new THREE.MeshBasicMaterial({ color, toneMapped: false }));
  const motes = Array.from({ length: 17 }, (_, i) => {
    const mote = motion(orb(p, mint, 0, 0, 0, 0.012, 'lit'));
    mote.material = moteMaterials[i%2];
    return mote;
  });
  animate((t, dt) => {
    flash = drawInk(t, dt) ? 1 : flash*Math.exp(-6*dt);
    const boost = (mode === 'wash' ? 1 : 0)+flash;
    aura.material.opacity = 0.66+0.16*boost;
    aura.scale.setScalar(1.54+0.29*boost);
    battery.intensity = 2.3+1.45*boost;
    moteMaterials.forEach((m, i) => m.color.copy(moteColors[i]).multiplyScalar(1+boost*0.8));
    cell.position.y = 1.935+0.071*Math.sin(1.6*t);
    cell.rotation.y = t*0.6;
    band.position.set(0.24+0.68*Math.cos(t*1.8), 1.9+0.26*Math.sin(t*1.8), 0.55*Math.sin(t*1.8));
    band.rotation.set(t*0.72, t*2.38, 0.32);
    motes.forEach((m, i) => {
      const f = (t*0.32+i/17)%1, a = t+i*2.4;
      m.position.set(0.24+0.52*Math.cos(a), 1.31+f*1.33, 0.48*Math.sin(a));
      m.scale.setScalar((0.017+0.008*boost)*Math.sin(f*PI));
    });
  });
  return { setLightTableMode, getLightTableMode: () => mode, ...loupe,
    toggleIssueNote: () => noteOpen = !noteOpen, getIssueNoteOpen: () => noteOpen };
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
  const colors = [gold, cyan, violet, 0xff527b], flowers = [];
  // Petal clusters sit directly below the four outer loops of the flight path.
  const phases = [PI/4, 3*PI/4, 5*PI/4, 7*PI/4];
  phases.forEach((a, i) => {
    const x = 0.58*Math.sin(a), z = 0.315*Math.sin(2*a);
    const flower = node(p, x, 1.003, z);
    const h = 0.274+0.042*Math.sin(a);
    flowers.push(v(x, 1.003+h, z));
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
  const circuit = glow(p, violet, 0, 2.46, 0, 1.03, 0.28);
  const scent = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(4*32*3), 3);
  const hues = new THREE.BufferAttribute(new Float32Array(positions.array.length), 3);
  scent.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  scent.setAttribute('color', hues.setUsage(THREE.DynamicDrawUsage));
  scent.boundingSphere = new THREE.Sphere(v(0, 1.5, 0), 1);
  const cloud = new THREE.Points(scent, new THREE.PointsMaterial({
    vertexColors: true, size: 0.046, map: circuit.material.map, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  }));
  cloud.raycast = () => {};
  p.add(cloud);
  const sweet = colors.map(c => new THREE.Color(c)), toxic = [new THREE.Color(0xff28c7), new THREE.Color(0xffa11d)];
  const ages = [5, 5, 5, 5], bitter = [false, false, false, false];
  const start = v(), route = v(), previous = v();
  const ease = THREE.MathUtils.smoothstep;
  let chosen = 0, excitation = 0;
  function triggerFlowerScent(index, isBitter = false) {
    if (!Number.isInteger(index) || !flowers[index]) return;
    chosen = index;
    ages[index] = 0;
    bitter[index] = isBitter;
    start.copy(fly.position);
    circuit.material.color.copy(isBitter ? toxic[0] : sweet[index]);
  }
  animate((t, dt) => {
    let count = 0;
    for (let i = 0; i < 4; i++) {
      ages[i] += dt;
      const flower = flowers[i], age = ages[i];
      const active = age < 2 ? 32 : 8;
      for (let j = 0; j < active; j++) {
        const burst = j >= 8;
        const f = burst ? age/(1.25+0.18*(j%5)) : (t*0.43+j/8)%1;
        if (f >= 1) continue;
        const r = burst ? 0.03+0.17*f : 0.065+0.019*Math.sin(t+j);
        const angle = j*2.4+i+f*2;
        const color = burst && bitter[i] ? toxic[j%2] : sweet[i];
        const strength = (burst ? 2.6 : 0.85)*Math.sin(PI*f);
        const n = count++;
        positions.setXYZ(n, flower.x+r*Math.cos(angle), flower.y+0.06+f*(burst ? 0.34 : 0.27), flower.z+r*Math.sin(angle));
        hues.setXYZ(n, color.r*strength, color.g*strength, color.b*strength);
      }
    }
    scent.setDrawRange(0, count);
    positions.needsUpdate = hues.needsUpdate = true;
    const age = ages[chosen], a = t*1.25;
    excitation = Math.exp(-2.6*age);
    circuit.material.opacity = 0.28+0.66*excitation;
    circuit.scale.setScalar(1.03+0.78*excitation);
    previous.copy(fly.position);
    fly.position.set(0.58*Math.sin(a), 1.44+0.042*Math.sin(a)+0.199*Math.cos(2*a)**2, 0.315*Math.sin(2*a));
    let flap = 1;
    if (age < 5) {
      const target = flowers[chosen], approach = ease(age, 0, 1.65);
      route.lerpVectors(start, target, approach);
      route.y += 0.13*approach+0.12*Math.sin(PI*approach);
      if (bitter[chosen]) {
        const dart = ease(age, 2.18, 2.62);
        route.x -= target.x*1.65*dart;
        route.z -= target.z*1.5*dart;
        route.y += approach*(0.11+0.022*Math.sin(19*age)+0.22*dart);
      } else flap = 1-approach+ease(age, 3.05, 3.43);
      fly.position.lerp(route, 1-ease(age, 3.15, 5));
    }
    const dx = fly.position.x-previous.x, dz = fly.position.z-previous.z;
    if (dx*dx+dz*dz > 1e-10) fly.rotation.y = Math.atan2(dx, dz);
    wings[0].rotation.z = -0.48-0.74*flap*Math.sin(79*t);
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
        animate(t => {
          pulse.position.lerpVectors(a, b, (t*1.56+j*0.31+n*0.15)%1);
          pulse.scale.setScalar(0.022+0.05*excitation);
        });
      }
    });
  });
  sign(p, ['16 PN → 800 KC → 32 CX · 200 Hz'], 0, 2.987, 0, 2.26, 0.234, cyan);
  return triggerFlowerScent;
}

function theater(k) {
  const { station, node, box, drum, orb, panel, sign, light, glow, motion, animate } = k;
  const p = station('genesis_theater', 'GENESIS · STORY THEATER', -8.8, -17.2, 0, 3.46, 1.54, 0.82, gold, walnut, 1.74);
  const stage = node(p, 0, 0.82, -0.43);
  box(stage, 0x341627, 0, 1.071, -0.126, 3.25, 2.14, 0.19);
  box(stage, brass, 0, 1.071, 0, 2.07, 2.065, 0.067, 'alloy');
  const genesis = new THREE.TextureLoader().load('../assets/img/VISUAL NOVEL GAME GENERATOR HACKATHON PROJECT.png?v=2');
  const backdrop = panel(stage, genesis, 0, 1.071, 0.038, 2.014, 2.014);
  // Feather the beam on a translucent flat, like a painted theatrical scrim.
  const rig = motion(node(stage, 0, 1.94, 0.32));
  const scrim = document.createElement('canvas');
  scrim.width = 128;
  scrim.height = 256;
  const ctx = scrim.getContext('2d');
  for (let y = 0; y < 256; y++) {
    const radius = 5+59*y/256;
    const fade = ctx.createLinearGradient(64-radius, 0, 64+radius, 0);
    fade.addColorStop(0, '#ffffff00');
    fade.addColorStop(0.5, '#fff');
    fade.addColorStop(1, '#ffffff00');
    ctx.globalAlpha = (0.43-0.27*y/256)*Math.min(1, (256-y)/25);
    ctx.fillStyle = fade;
    ctx.fillRect(0, y, 128, 1);
  }
  const beam = panel(rig, new THREE.CanvasTexture(scrim), 0, -1, 0, 1.08, 2);
  beam.material.blending = THREE.AdditiveBlending;
  beam.material.depthWrite = false;
  beam.renderOrder = 1;
  beam.raycast = () => {};
  const spot = k.pool(stage, 0, 0.016, 0.34, 1.15, 0.63, gold, 0.63);
  const bulb = glow(rig, gold, 0, 0, 0, 0.34, 0.7);
  const [sun, moon, emerald, crimson] = [0xffd582, violet, mint, 0xff285a].map(c => new THREE.Color(c));
  let branch = 'citadel', abyss = 0, curtainOpen = 0, closing = false;
  function setStoryBranch(next) {
    if (next === 'citadel' || next === 'abyss') {
      branch = next;
      closing = true;
    }
    return branch;
  }
  animate((t, dt) => {
    curtainOpen = THREE.MathUtils.clamp(curtainOpen+dt*(closing ? -2.4 : 1.2), 0, 1);
    if (!curtainOpen) closing = false;
    abyss = THREE.MathUtils.damp(abyss, branch === 'abyss' ? 1 : 0, 4, dt);
    const tint = beam.material.color.lerpColors(sun, moon, abyss);
    backdrop.material.color.setRGB(1-0.36*abyss, 1-0.62*abyss, 1);
    spot.material.color.copy(tint);
    bulb.material.color.copy(tint);
    footlight.color.copy(tint);
    bookGlow.material.color.lerpColors(emerald, crimson, abyss);
    rig.rotation.z = 0.37*Math.sin(t*0.72+abyss*PI);
    spot.position.x = 1.94*Math.tan(rig.rotation.z);
  });
  for (const side of [-1, 1]) {
    const velvet = motion(node(stage, side*1.6, 0, 0));
    animate(() => {
      velvet.scale.x = 2.55-1.55*THREE.MathUtils.smoothstep(curtainOpen, 0, 1);
    });
    for (let j = 0; j < 7; j++) {
      const curtain = drum(velvet, j%2 ? 0x941734 : 0xbd2947, side*(-0.532+j*0.083), 1.083,
        0.114+0.043*Math.cos(j*3.14), 0.095, 2.081);
      curtain.rotation.z = -side*(6-j)*0.013;
    }
    box(stage, brass, side*1.324, 0.865, 0.125, 0.634, 0.089, 0.298, 'alloy');
    drum(stage, brass, side*1.643, 1.075, 0.135, 0.059, 2.15, 'alloy');
    orb(stage, gold, side*1.643, 2.18, 0.135, 0.101, 'lit');
    const shard = motion(k.shape(stage, new THREE.OctahedronGeometry(0.13), mint,
      side*0.56, 0.15, 0.62, 'lit'));
    shard.material = shard.material.clone();
    shard.scale.set(0.55, 1, 0.18);
    animate(() => {
      shard.material.color.copy(bookGlow.material.color);
      shard.position.x = side*(0.56+0.38*abyss);
      shard.rotation.z = side*(0.12-0.66*abyss);
    });
    // Layered foreground flats rock on their own small pivots like paper puppets.
    for (let layer = 0; layer < 2; layer++) {
      const tree = motion(node(stage, side*(0.66+layer*0.24), 0.06, 0.19+layer*0.27));
      tree.scale.setScalar(layer ? 1 : 0.64);
      const color = layer ? 0x231b32 : 0x594161;
      box(tree, color, 0, 0.229, 0, 0.043, 0.458, 0.034);
      for (let j = 0; j < 3; j++) k.shape(tree, new THREE.ConeGeometry(0.225-j*0.042, 0.32, 9),
        color, 0, 0.29+j*0.153, 0).scale.z = 0.19;
      animate(t => {
        const wind = 1.35*t+side+layer*0.7;
        tree.position.x = side*(0.66+layer*0.24+abyss*(layer ? -0.38 : 0.25));
        tree.rotation.z = side*abyss*(layer ? 0.35 : -0.26)+0.086*Math.sin(wind)+0.023*Math.sin(2.6*wind);
        tree.position.y = 0.037+0.028*Math.cos(wind*0.81);
      });
    }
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
    if (!(i%2)) {
      const accent = glow(p, mint, x, 0.94, 0.689, 0.296);
      animate(() => accent.material.color.copy(bookGlow.material.color));
    }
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
  const bookGlow = glow(lectern, mint, 0, 0.12, 0, 0.72, 0.48);
  const footlight = light(p, gold, 0, 1.47, 0.72, 2.6, 3.6);
  return { setStoryBranch, getStoryBranch: () => branch };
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
  sign(chart, ['TIMESTRAL · THE COST OF BEING RIGHT'], 0, 1.123, 0, 2.67, 0.227, violet);
  const results = [
    'FEES OFF · +1.08% · 256 TRADES · 51.17% CORRECT',
    'FEES ON · −22.14% · 256 TRADES · 1.17% PROFITABLE'
  ].map((text, i) => {
    const color = i ? '#ff6a57' : '#65ffbb';
    return createCanvasSign([text], { width: 1536, height: 118, titleColor: color, border: color, bg: '#080e20' });
  });
  const display = k.panel(chart, results[0], 0, 0.883, 0.02, 2.67, 0.205);
  let feesOn = false;
  const price = (i, t) => feesOn
    ? (10-i)*0.043+0.074*Math.sin(i*0.77+t)+0.027*Math.sin(i*2.7-t*1.56)
    : (i-10)*0.022+0.157*Math.sin(i*0.77+t)+0.069*Math.sin(i*2.7-t*1.56);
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
      body.material.color.set(feesOn ? (close >= open ? gold : 0xff254e) : (close >= open ? up : down));
    });
  }
  const keys = node(p, 0, 0.961, 0.371);
  keys.rotation.x = 0.137;
  box(keys, 0x3d3656, 0, 0, 0, 2.55, 0.072, 0.426);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) {
    box(keys, i%5 ? 0x686585 : violet, (i-6.5)*0.093, 0.047, (j-1)*0.104, 0.083, 0.035, 0.093);
  }
  const buttons = [];
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const key = drum(keys, [mint, gold, violet][i], side*(0.795+i*0.155), 0.069, 0, 0.056, 0.071, 'lit');
    buttons.push(motion(key));
  }
  // A single draw call for ten tumbling coins leaving the payout slot.
  box(p, brass, 1.46, 0.84, 0.48, 0.215, 0.091, 0.236, 'alloy');
  const coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.044, 0.044, 0.012, 12),
    new THREE.MeshStandardMaterial({ color: 0xffbf54, metalness: 0.47, roughness: 0.29 }), 10);
  const coin = new THREE.Object3D();
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coins.boundingSphere = new THREE.Sphere(v(0, -0.4, 0), 0.64);
  k.put(p, coins, 1.525, 0.81, 0.48);
  coins.visible = false;
  let drain = 0;
  function setTimestralFees(on) {
    feesOn = !!on;
    display.material.map = results[+feesOn];
    coins.visible = feesOn;
    if (!feesOn) drain = 0;
  }
  animate((t, dt) => {
    buttons.forEach((button, i) => {
      const pressed = (i >= 3) === feesOn;
      button.position.y = THREE.MathUtils.damp(button.position.y, pressed ? 0.04 : 0.069, 24, dt);
    });
    if (!feesOn) return;
    drain += dt*1.26;
    for (let i = 0; i < coins.count; i++) {
      const f = Math.max(0, drain-i/10)%1;
      coin.position.set(0.08*f, -0.8*f*f, Math.sin(i*4)*(0.043+0.062*f));
      coin.rotation.set(f*12+i, f*7, i*3.1+f*4);
      coin.scale.setScalar(Math.min(1, f*12, (1-f)*12));
      coin.updateMatrix();
      coins.setMatrixAt(i, coin.matrix);
    }
    coins.instanceMatrix.needsUpdate = true;
  });
  light(p, 0x9776ff, 0, 1.77, 0.536, 2.88, 3.75);
  person(p, 'standing_watch', 'glasses', 1.036, 0.951, -2.46, 0x624e9a, cyan);
  collider(p, 1.036, 0.951, 0.85, 0.756);
  return { setTimestralFees, getTimestralState: () => ({ feesOn }) };
}

function chessCorner(k, onMove, onChessWin) {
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
  const replay = createChessReplay({ boardGroup: board, pieceFactory: piece, squarePos,
    onGameChange: showGame, onMove, onChessWin });
  animate((time, dt) => {
    replay.update(dt);
    const state = replay.getState();
    if (shownPly !== state.ply) showGame(state);
  });
  // A sibling keeps direct hits on the bag out of the chess station's recursive raycast.
  const gym = node(p.parent);
  gym.position.copy(p.position);
  gym.rotation.copy(p.rotation);
  gym.translateZ(-1.973);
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
  const target = { object: bag, id: 'mma_bag', type: 'mma_bag', title: 'MMA Heavy Bag',
    prompt: 'Punch Heavy Bag', room: 'fun_room', radius: 2.6, focusPoint: v() };
  let bagAngleX = 0, bagAngleZ = 0, bagVelX = 0, bagVelZ = 0, bagSpin = 0, bagSpinVel = 0;
  function punchBag(dirX = 0, dirZ = -1) {
    const length = Math.hypot(dirX, dirZ);
    if (!length || !Number.isFinite(length)) return;
    // Rotate the world-space impulse into the gym's local frame.
    const c = Math.cos(gym.rotation.y), s = Math.sin(gym.rotation.y);
    const x = (dirX*c-dirZ*s)/length, z = (dirX*s+dirZ*c)/length;
    bagVelX -= z*0.44;
    bagVelZ += x*0.44;
    bagSpinVel = THREE.MathUtils.clamp(bagSpinVel+(x < 0 ? -1 : 1)*1.23, -2, 2);
  }
  animate((t, dt) => {
    const gravity = 9.81/2.727;
    bagVelX += dt*(0.027*Math.cos(1.44*t)-gravity*Math.sin(bagAngleX)-0.95*bagVelX);
    bagVelZ += dt*(0.038*Math.sin(1.55*t)-gravity*Math.sin(bagAngleZ)-0.95*bagVelZ);
    bagSpinVel -= dt*(5*bagSpin+1.68*bagSpinVel);
    bagAngleX += dt*bagVelX;
    bagAngleZ += dt*bagVelZ;
    bagSpin += dt*bagSpinVel;
    // Limit repeated punches to the clearance between the wall and the chess table.
    const limit = Math.max(1, Math.hypot(bagAngleX, bagAngleZ)/0.173);
    bagAngleX /= limit;
    bagAngleZ /= limit;
    if (limit > 1) { bagVelX *= 0.25; bagVelZ *= 0.25; }
    bag.rotation.set(bagAngleX, bagSpin, bagAngleZ, 'XZY');
    bag.localToWorld(target.focusPoint.set(0, -2.727, 0));
  });
  for (const s of [-1, 1]) {
    const bell = node(gym, 0.558, 0.046, s*0.287);
    bell.rotation.y = 0.43;
    orb(bell, 0x474558, 0, 0.165, 0, 0.173, 'alloy', 0.159, 0.173);
    ring(bell, 0x54586a, 0, 0.351, 0, 0.118, 0.034, 'alloy');
    drum(bell, 0x252433, 0, 0.027, 0, 0.124, 0.054);
    orb(bell, s > 0 ? gold : mint, 0, 0.174, 0.165, 0.046, 'lit', 0.046, 0.012);
  }
  return { replay, punchBag, target };
}

export function buildFunProjectsRoom(options = {}) {
  const kit = createRoomKit('fun_room', FUN_ROOM_EXHIBITS);
  const celebrateChessWin = posters(kit);
  const studio = comicStudio(kit);
  const triggerFlowerScent = terrarium(kit);
  const story = theater(kit);
  const { setTimestralFees, getTimestralState } = market(kit);
  const { replay, punchBag, target } = chessCorner(kit, options.onChessMove, () => {
    celebrateChessWin();
    options.onChessWin?.();
  });
  const kitResult = kit.finish();
  kitResult.interactables.push(target);
  return {
    ...kitResult,
    ...studio, ...story,
    pickRandomChessGame: replay.selectGame, getChessState: replay.getState,
    enterChessPuzzle: replay.enterPuzzleMode, exitChessPuzzle: replay.exitPuzzleMode,
    getChessPuzzleState: replay.getPuzzleState, submitChessPuzzleMove: replay.submitPuzzleMove,
    revealChessPuzzleMove: replay.revealPuzzleMove, celebrateChessWin,
    setTimestralFees, getTimestralState, triggerFlowerScent, punchBag
  };
}
