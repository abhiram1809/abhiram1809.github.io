// Theme-specific outer-space celestial spectacles for seasonal porch themes.
// Every builder receives { T, texture, haloMap, sunPos, blackHolePos } and returns
// { group, update(dt, elapsed, localElapsed, reducedMotion) }.

const { sin, cos, max, min, abs, pow, sqrt, hypot, floor, PI } = Math;
const TAU = PI * 2;

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function safeTex(ctx, w, h, draw, repeatX = false) {
  const map = ctx.texture(w, h, draw);
  map.wrapS = repeatX ? ctx.T.RepeatWrapping : ctx.T.ClampToEdgeWrapping;
  map.wrapT = ctx.T.ClampToEdgeWrapping;
  return map;
}

function addSprite(T, parent, map, color, size, opacity = 1, blending = T.AdditiveBlending) {
  const mat = new T.SpriteMaterial({
    map,
    color,
    opacity,
    fog: false,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending,
  });
  const sprite = new T.Sprite(mat);
  sprite.scale.set(size, size, 1);
  parent.add(sprite);
  return sprite;
}

// Build a smooth camera-facing-biased ribbon strip along a CatmullRomCurve3.
function buildRibbonGeometry(T, curve, segments, halfWidthFn, upHint = new T.Vector3(0, 1, 0)) {
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices = new Uint16Array(segments * 6);
  const tangent = new T.Vector3();
  const side = new T.Vector3();
  const pt = new T.Vector3();
  const fallback = new T.Vector3(0, 0, 1);

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, pt);
    curve.getTangentAt(u, tangent).normalize();
    side.crossVectors(tangent, upHint);
    if (side.lengthSq() < 1e-4) side.crossVectors(tangent, fallback);
    side.normalize();
    const hw = halfWidthFn(u);
    const bi = i * 6;
    positions[bi] = pt.x - side.x * hw;
    positions[bi + 1] = pt.y - side.y * hw;
    positions[bi + 2] = pt.z - side.z * hw;
    positions[bi + 3] = pt.x + side.x * hw;
    positions[bi + 4] = pt.y + side.y * hw;
    positions[bi + 5] = pt.z + side.z * hw;

    const ui = i * 4;
    uvs[ui] = u;
    uvs[ui + 1] = 0;
    uvs[ui + 2] = u;
    uvs[ui + 3] = 1;

    if (i < segments) {
      const a = i * 2;
      const ii = i * 6;
      indices[ii] = a;
      indices[ii + 1] = a + 1;
      indices[ii + 2] = a + 2;
      indices[ii + 3] = a + 1;
      indices[ii + 4] = a + 3;
      indices[ii + 5] = a + 2;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

// Build a tall vertical curtain mesh along a horizontal-ish CatmullRomCurve3.
function buildCurtainGeometry(T, curve, uSegs, vSegs, heightFn) {
  const count = (uSegs + 1) * (vSegs + 1);
  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices = new Uint16Array(uSegs * vSegs * 6);
  const pt = new T.Vector3();

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    curve.getPointAt(u, pt);
    const h = heightFn(u);
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const idx = iu * (vSegs + 1) + iv;
      positions[idx * 3] = pt.x;
      positions[idx * 3 + 1] = pt.y + v * h;
      positions[idx * 3 + 2] = pt.z;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }
  let k = 0;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * (vSegs + 1) + iv;
      const b = a + vSegs + 1;
      indices[k++] = a;
      indices[k++] = b;
      indices[k++] = a + 1;
      indices[k++] = b;
      indices[k++] = b + 1;
      indices[k++] = a + 1;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setIndex(new T.BufferAttribute(indices, 1));
  return geo;
}

// Tapered glowing streak trail strip updated dynamically along a curved path.
function createStreakTrail(T, segs, maxWidth, color, whiteMix = 0.65, blending = T.AdditiveBlending) {
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const alphas = new Float32Array((segs + 1) * 2);
  const indices = new Uint16Array(segs * 6);
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const ii = i * 6;
    indices[ii] = a;
    indices[ii + 1] = a + 1;
    indices[ii + 2] = a + 2;
    indices[ii + 3] = a + 1;
    indices[ii + 4] = a + 3;
    indices[ii + 5] = a + 2;
  }
  const geo = new T.BufferGeometry();
  const posAttr = new T.BufferAttribute(positions, 3);
  const alphaAttr = new T.BufferAttribute(alphas, 1);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('aAlpha', alphaAttr);
  geo.setIndex(new T.BufferAttribute(indices, 1));
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 130);

  const mat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending,
    toneMapped: false,
    uniforms: {
      uColor: { value: new T.Color(color) },
      uOpacity: { value: 0 },
      uWhiteMix: { value: whiteMix },
    },
    vertexShader: `
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uWhiteMix;
      varying float vAlpha;
      void main() {
        float core = pow(vAlpha, 0.72);
        vec3 col = mix(uColor, vec3(1.0, 0.99, 0.93), pow(vAlpha, 2.6) * uWhiteMix);
        gl_FragColor = vec4(col, core * uOpacity);
      }`,
  });

  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;

  const pA = new T.Vector3();
  const pB = new T.Vector3();
  const tan = new T.Vector3();
  const toCam = new T.Vector3();
  const side = new T.Vector3();
  const fallback = new T.Vector3(0, 1, 0);

  function setPath(sampleFn, tHead, tLen, opacity) {
    mat.uniforms.uOpacity.value = opacity;
    for (let i = 0; i <= segs; i++) {
      const f = i / segs; // 0 = tail, 1 = head
      const t = tHead - (1 - f) * tLen;
      sampleFn(t, pA);
      sampleFn(t + 0.015, pB);
      tan.subVectors(pB, pA);
      if (tan.lengthSq() < 1e-6) tan.set(1, 0, 0);
      tan.normalize();
      toCam.set(-pA.x, 2 - pA.y, 11 - pA.z).normalize();
      side.crossVectors(tan, toCam);
      if (side.lengthSq() < 1e-5) side.crossVectors(tan, fallback);
      side.normalize();
      const w = maxWidth * (0.1 + 0.9 * pow(f, 0.85)) * sin(min(1, f * 1.15) * PI * 0.5 + 0.001);
      const bi = i * 6;
      positions[bi] = pA.x - side.x * w;
      positions[bi + 1] = pA.y - side.y * w;
      positions[bi + 2] = pA.z - side.z * w;
      positions[bi + 3] = pA.x + side.x * w;
      positions[bi + 4] = pA.y + side.y * w;
      positions[bi + 5] = pA.z + side.z * w;
      alphas[i * 2] = f;
      alphas[i * 2 + 1] = f;
    }
    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;
  }

  return { mesh, mat, setPath };
}

// ============================================================================
// 1. HOLI — Cosmic Gulal Supernova Blooms
// ============================================================================
function holi(ctx) {
  const { T, haloMap } = ctx;
  const rng = createRng(202703);
  const group = new T.Group();
  group.name = 'spectacle_holi';

  const palette = [0xff2090, 0xff6818, 0x12e7cf, 0xffce18, 0x974aff];

  // Three distinct sculpted, painterly gulal powder-plume textures (no white blowout center).
  const cloudMaps = [0, 1, 2].map((variant) => {
    const r = createRng(7100 + variant * 131);
    return safeTex(ctx, 256, 256, (c, w, h) => {
      const cx = w / 2;
      const cy = h / 2;

      // Soft airy center base (low alpha so overlapping hues stay velvety & saturated).
      const base = c.createRadialGradient(cx, cy, 8, cx, cy, 108);
      base.addColorStop(0, 'rgba(255,255,255,0.42)');
      base.addColorStop(0.38, 'rgba(255,255,255,0.34)');
      base.addColorStop(0.72, 'rgba(255,255,255,0.12)');
      base.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = base;
      c.fillRect(0, 0, w, h);

      // Sweeping curved thrown-powder arms radiating outward like festive gulal in motion.
      const arms = 5 + variant;
      for (let i = 0; i < arms; i++) {
        const a0 = (i / arms) * TAU + variant * 0.45 + (r() - 0.5) * 0.35;
        const twist = (i % 2 ? 1 : -1) * (0.45 + r() * 0.45);
        for (let step = 0; step < 9; step++) {
          const f = step / 8;
          const a = a0 + twist * f;
          const dist = 14 + f * 78 + (r() - 0.5) * 10;
          const px = cx + cos(a) * dist;
          const py = cy + sin(a) * dist;
          const rx = 18 + (1 - f * 0.45) * 26 + r() * 12;
          const ry = 10 + (1 - f * 0.5) * 16 + r() * 8;
          c.save();
          c.translate(px, py);
          c.rotate(a + 0.35);
          c.scale(1, ry / rx);
          const g = c.createRadialGradient(0, 0, 1, 0, 0, rx);
          const al = (0.34 - f * 0.14) * (0.7 + r() * 0.45);
          g.addColorStop(0, `rgba(255,255,255,${al})`);
          g.addColorStop(0.55, `rgba(255,255,255,${al * 0.48})`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(0, 0, rx, 0, TAU);
          c.fill();
          c.restore();
        }
      }

      // Organic thrown-powder droplets & splatter fringe.
      for (let i = 0; i < 190; i++) {
        const a = r() * TAU;
        const d = 22 + pow(r(), 0.78) * 100;
        const sr = 0.9 + pow(r(), 2.2) * 4.2;
        c.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`;
        c.beginPath();
        c.arc(cx + cos(a) * d, cy + sin(a) * d, sr, 0, TAU);
        c.fill();
      }
    });
  });

  // Rich, saturated ambient gulal nebula veils (NormalBlending so colors stay vivid, never white).
  const veils = [
    { pos: [46, 22, -4], size: 32, color: 0xff2090, op: 0.28, rot: 0.4 },
    { pos: [44, 27, 20], size: 30, color: 0x12e7cf, op: 0.26, rot: 2.5 },
    { pos: [48, 19, -20], size: 28, color: 0xffce18, op: 0.23, rot: 0.9 },
    { pos: [30, 28, 36], size: 32, color: 0x974aff, op: 0.26, rot: 1.9 },
    { pos: [14, 38, -24], size: 36, color: 0xff6818, op: 0.22, rot: 1.3 },
    { pos: [-34, 17, -16], size: 32, color: 0xff2090, op: 0.24, rot: 3.1 },
    { pos: [-46, 24, 24], size: 34, color: 0x12e7cf, op: 0.22, rot: 0.7 },
  ].map((v, i) => {
    const s = addSprite(T, group, cloudMaps[i % 3], v.color, v.size, v.op, T.NormalBlending);
    s.position.set(...v.pos);
    s.material.rotation = v.rot;
    return { s, baseOp: v.op, baseSize: v.size, baseRot: v.rot, phase: i * 1.1 };
  });

  // 8 art-directed supernova gulal bloom sites spaced cleanly so each thrown hue stands apart.
  // Delay values ensure the first rich blooms burst within ~0.3-1.6s of localElapsed.
  const bloomConfigs = [
    { pos: [45, 22.5, -10], scale: 25, c1: 0xff2090, c2: 0xffce18, c3: 0x974aff, period: 22, delay: -1.8, hold: true },
    { pos: [50, 25.5, 10], scale: 24, c1: 0x12e7cf, c2: 0xff6818, c3: 0xff2090, period: 23, delay: -0.2, hold: true },
    { pos: [38, 21.5, 24], scale: 22, c1: 0xffce18, c2: 0x974aff, c3: 0x12e7cf, period: 24, delay: 1.4, hold: true },
    { pos: [44, 19.5, -24], scale: 23, c1: 0xff6818, c2: 0xff2090, c3: 0xffce18, period: 25, delay: 4.1, hold: false },
    { pos: [14, 38, -22], scale: 26, c1: 0x974aff, c2: 0x12e7cf, c3: 0xff6818, period: 26, delay: 6.2, hold: false },
    { pos: [-8, 36, 36], scale: 26, c1: 0xff2090, c2: 0xffce18, c3: 0x974aff, period: 27, delay: 8.5, hold: false },
    { pos: [-34, 17, -14], scale: 23, c1: 0x12e7cf, c2: 0xff6818, c3: 0xffce18, period: 25, delay: 3.4, hold: false },
    { pos: [-44, 24, 26], scale: 24, c1: 0x974aff, c2: 0xff2090, c3: 0xffce18, period: 26, delay: 5.8, hold: false },
  ];

  // Crisp tiny pigment dot texture for vivid non-blown-out powder sparks.
  const sparkDotMap = safeTex(ctx, 64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.82)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.18)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

  const blooms = bloomConfigs.map((cfg, idx) => {
    const pivot = new T.Group();
    pivot.position.set(...cfg.pos);
    group.add(pivot);

    // Subtle tinted accent flash (NOT a big white blowout core!).
    const inner = addSprite(T, pivot, haloMap, cfg.c2, cfg.scale * 0.28, 0, T.AdditiveBlending);
    // Layered saturated pigment billows using NormalBlending with slight offset separation.
    const main = addSprite(T, pivot, cloudMaps[idx % 3], cfg.c1, cfg.scale, 0, T.NormalBlending);
    const swirl = addSprite(T, pivot, cloudMaps[(idx + 1) % 3], cfg.c2, cfg.scale * 1.08, 0, T.NormalBlending);
    const aura = addSprite(T, pivot, cloudMaps[(idx + 2) % 3], cfg.c3, cfg.scale * 1.28, 0, T.NormalBlending);
    swirl.position.set((idx % 2 ? 1 : -1) * 2.1, 1.4, -0.6);
    aura.position.set((idx % 2 ? -1 : 1) * 2.6, -1.5, -1.2);

    // Expanding multi-hued gulal powder-spark particles radiating around each bloom.
    const count = 88;
    const basePos = new Float32Array(count * 3);
    const dirs = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);
    const cChoices = [cfg.c1, cfg.c2, cfg.c3, palette[idx % 5], palette[(idx + 2) % 5]];
    const tmpCol = new T.Color();
    for (let i = 0; i < count; i++) {
      const z = rng() * 2 - 1;
      const a = rng() * TAU;
      const rr = sqrt(max(0, 1 - z * z));
      dirs[i * 3] = rr * cos(a);
      dirs[i * 3 + 1] = z;
      dirs[i * 3 + 2] = rr * sin(a);
      speeds[i] = cfg.scale * (0.28 + rng() * 0.78);
      tmpCol.setHex(cChoices[i % cChoices.length]);
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    const geo = new T.BufferGeometry();
    const posAttr = new T.BufferAttribute(basePos, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    const sparkMat = new T.PointsMaterial({
      map: sparkDotMap,
      size: 1.85,
      vertexColors: true,
      fog: false,
      transparent: true,
      opacity: 0,
      blending: T.NormalBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sparks = new T.Points(geo, sparkMat);
    sparks.frustumCulled = false;
    pivot.add(sparks);

    return { cfg, pivot, inner, main, swirl, aura, basePos, dirs, speeds, posAttr, sparkMat, rot0: rng() * TAU };
  });

  // 6 playful multicolored gulal comet streaks sweeping across the East-South hero zone & panorama.
  const cometSpecs = [
    { a: [44, 34, 28], c: [54, 27, 2], b: [42, 16, -24], color: 0xff2090, period: 10.5, delay: 0.35, w: 0.56 },
    { a: [40, 18, -26], c: [55, 31, 4], b: [36, 23, 34], color: 0x12e7cf, period: 11.8, delay: 1.9, w: 0.56 },
    { a: [58, 16, 16], c: [52, 34, -4], b: [24, 32, -28], color: 0xffce18, period: 13.5, delay: 4.4, w: 0.5 },
    { a: [26, 26, 42], c: [46, 36, 24], b: [56, 18, -12], color: 0xff6818, period: 14.6, delay: 6.8, w: 0.5 },
    { a: [-22, 42, -32], c: [8, 46, -16], b: [42, 32, 0], color: 0x974aff, period: 16.0, delay: 8.4, w: 0.52 },
    { a: [-50, 22, 22], c: [-20, 34, 38], b: [26, 26, 42], color: 0xff2090, period: 17.2, delay: 3.1, w: 0.5 },
  ];

  const comets = cometSpecs.map((sp) => {
    const va = new T.Vector3(...sp.a);
    const vc = new T.Vector3(...sp.c);
    const vb = new T.Vector3(...sp.b);
    // Low whiteMix keeps Holi pigment streaks electric & richly colored rather than white.
    const trail = createStreakTrail(T, 20, sp.w, sp.color, 0.16, T.NormalBlending);
    const head = addSprite(T, group, sparkDotMap, sp.color, 2.4, 0, T.NormalBlending);
    const headGlow = addSprite(T, group, haloMap, sp.color, 5.2, 0, T.AdditiveBlending);
    group.add(trail.mesh);
    const sample = (t, out) => {
      const u = clamp(t, -0.05, 1.05);
      const inv = 1 - u;
      out.set(
        inv * inv * va.x + 2 * inv * u * vc.x + u * u * vb.x,
        inv * inv * va.y + 2 * inv * u * vc.y + u * u * vb.y,
        inv * inv * va.z + 2 * inv * u * vc.z + u * u * vb.z
      );
      return out;
    };
    return { sp, trail, head, headGlow, sample, tmp: new T.Vector3() };
  });

  function update(dt, elapsed, localElapsed, reducedMotion) {
    const t = reducedMotion ? 2.4 : localElapsed;
    const breath = reducedMotion ? 0 : elapsed;

    // Gentle ambient veil shimmer.
    for (const v of veils) {
      v.s.material.opacity = v.baseOp * (0.86 + 0.14 * sin(breath * 0.45 + v.phase));
      v.s.material.rotation = v.baseRot + breath * 0.015;
    }

    // Periodic gulal supernova blooms.
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      const { cfg } = b;
      let age;
      if (reducedMotion) {
        if (!cfg.hold) {
          b.pivot.visible = false;
          continue;
        }
        age = 2.8;
      } else {
        const raw = t - cfg.delay;
        if (raw < 0) {
          b.pivot.visible = false;
          continue;
        }
        age = raw % cfg.period;
      }

      const dur = 8.8;
      if (age > dur) {
        b.pivot.visible = false;
        continue;
      }
      b.pivot.visible = true;
      const p = age / dur;
      const easeOut = 1 - pow(1 - clamp(p / 0.55), 3);
      const fadeIn = smoothstep(0, 0.09, p);
      const fadeOut = 1 - smoothstep(0.46, 1.0, p);
      const env = fadeIn * fadeOut * (reducedMotion ? 0.85 : 1.0);

      // Subtle tinted accent pulse at ignition (zero white blowout).
      const coreEnv = smoothstep(0, 0.05, p) * (1 - smoothstep(0.1, 0.42, p));
      b.inner.material.opacity = coreEnv * 0.34 * (reducedMotion ? 0.55 : 1.0);
      b.inner.scale.setScalar(cfg.scale * (0.24 + 0.45 * easeOut));

      // Rich velvety layered gulal plumes with gentle counter-rotation & rise.
      b.main.material.opacity = env * 0.82;
      b.main.scale.setScalar(cfg.scale * (0.38 + 0.92 * easeOut));
      b.main.material.rotation = b.rot0 + p * 0.36;

      b.swirl.material.opacity = env * 0.68;
      b.swirl.scale.setScalar(cfg.scale * (0.3 + 1.08 * easeOut));
      b.swirl.material.rotation = -b.rot0 - p * 0.28;

      b.aura.material.opacity = env * 0.54;
      b.aura.scale.setScalar(cfg.scale * (0.44 + 1.24 * easeOut));
      b.aura.material.rotation = b.rot0 * 0.5 + p * 0.14;

      b.pivot.position.set(cfg.pos[0], cfg.pos[1] + p * 2.2, cfg.pos[2]);

      // Expanding crisp multi-hued powder-spark shell.
      const spread = 0.25 + 1.18 * (1 - pow(1 - p, 2.2));
      const { basePos, dirs, speeds, posAttr } = b;
      const n = speeds.length;
      for (let j = 0; j < n; j++) {
        const d = speeds[j] * spread;
        const j3 = j * 3;
        basePos[j3] = dirs[j3] * d;
        basePos[j3 + 1] = dirs[j3 + 1] * d + p * p * 1.4;
        basePos[j3 + 2] = dirs[j3 + 2] * d;
      }
      posAttr.needsUpdate = true;
      b.sparkMat.opacity = env * 0.94;
    }

    // Playful multicolored comet streaks.
    for (const cm of comets) {
      if (reducedMotion) {
        cm.trail.mesh.visible = false;
        cm.head.visible = false;
        cm.headGlow.visible = false;
        continue;
      }
      const raw = t - cm.sp.delay;
      if (raw < 0) {
        cm.trail.mesh.visible = false;
        cm.head.visible = false;
        cm.headGlow.visible = false;
        continue;
      }
      const cyc = (raw % cm.sp.period) / cm.sp.period;
      const active = 0.26;
      if (cyc > active) {
        cm.trail.mesh.visible = false;
        cm.head.visible = false;
        cm.headGlow.visible = false;
        continue;
      }
      const p = cyc / active;
      const env = sin(p * PI);
      cm.trail.mesh.visible = true;
      cm.head.visible = true;
      cm.headGlow.visible = true;
      cm.trail.setPath(cm.sample, p, 0.28, env * 0.88);
      cm.sample(p, cm.tmp);
      cm.head.position.copy(cm.tmp);
      cm.headGlow.position.copy(cm.tmp);
      cm.head.material.opacity = env * 0.95;
      cm.headGlow.material.opacity = env * 0.36;
    }
  }

  update(0, 0, 0, false);
  return { group, update };
}

// ============================================================================
// 2. EASTER_SAKURA — Starlight Petal River & Spring Aurora
// ============================================================================
function easter_sakura(ctx) {
  const { T, haloMap } = ctx;
  const rng = createRng(202704);
  const group = new T.Group();
  group.name = 'spectacle_easter_sakura';

  // Delicate sakura petal texture.
  const petalMap = safeTex(ctx, 128, 128, (c, w, h) => {
    c.translate(w / 2, h / 2);
    const g = c.createLinearGradient(0, 50, 0, -54);
    g.addColorStop(0, 'rgba(255,155,195,0.92)');
    g.addColorStop(0.55, 'rgba(255,216,234,0.98)');
    g.addColorStop(1, 'rgba(255,248,252,1)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 50);
    c.bezierCurveTo(-40, 26, -42, -24, -14, -48);
    c.quadraticCurveTo(0, -34, 14, -48);
    c.bezierCurveTo(42, -24, 40, 26, 0, 50);
    c.fill();
  });

  // Whole 5-petal cherry blossom texture for hero flank sprites.
  const blossomMap = safeTex(ctx, 192, 192, (c, w, h) => {
    c.translate(w / 2, h / 2);
    for (let i = 0; i < 5; i++) {
      c.save();
      c.rotate((i / 5) * TAU);
      const g = c.createLinearGradient(0, -10, 0, -82);
      g.addColorStop(0, 'rgba(255,148,188,0.92)');
      g.addColorStop(0.55, 'rgba(255,220,236,0.95)');
      g.addColorStop(1, 'rgba(255,250,253,0.98)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -8);
      c.bezierCurveTo(-26, -24, -30, -64, -8, -80);
      c.quadraticCurveTo(0, -70, 8, -80);
      c.bezierCurveTo(30, -64, 26, -24, 0, -8);
      c.fill();
      c.restore();
    }
    const core = c.createRadialGradient(0, 0, 0, 0, 0, 22);
    core.addColorStop(0, 'rgba(255,225,112,1)');
    core.addColorStop(0.6, 'rgba(255,168,140,0.75)');
    core.addColorStop(1, 'rgba(255,168,140,0)');
    c.fillStyle = core;
    c.beginPath();
    c.arc(0, 0, 22, 0, TAU);
    c.fill();
  });

  // Closed looping Milky Way river sweeping prominently across the East-to-South hero zone
  // (azimuth +72°, elevation +23° toward South), then wrapping smoothly around the full dome.
  const riverCurve = new T.CatmullRomCurve3([
    new T.Vector3(36, 17, -26),
    new T.Vector3(49, 20, -10),
    new T.Vector3(51, 23, 6),
    new T.Vector3(44, 26, 24),
    new T.Vector3(28, 28, 40),
    new T.Vector3(-4, 31, 44),
    new T.Vector3(-34, 24, 30),
    new T.Vector3(-44, 17, 2),
    new T.Vector3(-30, 19, -24),
    new T.Vector3(2, 27, -36),
  ], true, 'catmullrom', 0.5);

  // Translucent pearlescent starlight river ribbon.
  const riverMat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;
      void main() {
        float across = sin(vUv.y * 3.14159265);
        float flow1 = 0.5 + 0.5 * sin(vUv.x * 37.7 - uTime * 0.55 + vUv.y * 4.5);
        float flow2 = 0.5 + 0.5 * sin(vUv.x * 62.8 - uTime * 0.9 - vUv.y * 7.2);
        float band = pow(across, 1.65) * (0.48 + 0.34 * flow1 + 0.18 * flow2);
        vec3 pink = vec3(1.0, 0.66, 0.80);
        vec3 gold = vec3(1.0, 0.87, 0.58);
        vec3 lav = vec3(0.80, 0.68, 1.0);
        vec3 col = mix(pink, gold, smoothstep(0.2, 0.85, flow1));
        col = mix(col, lav, (1.0 - across) * 0.45);
        gl_FragColor = vec4(col, band * 0.28 * uFade);
      }`,
  });
  const riverRibbon = new T.Mesh(
    buildRibbonGeometry(T, riverCurve, 128, (u) => 4.2 + 1.5 * sin(u * TAU * 3)),
    riverMat
  );
  group.add(riverRibbon);

  // 260 3D gently cupped drifting cherry blossom petals (single InstancedMesh draw call).
  const petalGeo = new T.PlaneGeometry(1, 1.25, 2, 2);
  const pAttr = petalGeo.attributes.position;
  for (let i = 0; i < pAttr.count; i++) {
    const px = pAttr.getX(i);
    const py = pAttr.getY(i);
    pAttr.setZ(i, 0.22 * (px * px + py * py * 0.4));
  }
  petalGeo.computeVertexNormals();
  const petalCount = 260;
  const petalMesh = new T.InstancedMesh(
    petalGeo,
    new T.MeshBasicMaterial({
      map: petalMap,
      side: T.DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.92,
    }),
    petalCount
  );
  petalMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  petalMesh.frustumCulled = false;
  group.add(petalMesh);

  const petalPalette = [0xffacc9, 0xffd6e6, 0xfff3f8, 0xffdf88, 0xff9ec2];
  const petalSeeds = Array.from({ length: petalCount }, (_, i) => {
    petalMesh.setColorAt(i, new T.Color(petalPalette[i % petalPalette.length]));
    return {
      u: rng(),
      speed: 0.011 + rng() * 0.012,
      offLat: (rng() - 0.5) * 9.5,
      offY: (rng() - 0.5) * 6.2,
      scale: 0.55 + rng() * 0.72,
      rotX: rng() * TAU,
      rotY: rng() * TAU,
      rotZ: rng() * TAU,
      spin: 0.45 + rng() * 1.15,
      sway: rng() * TAU,
    };
  });

  // 420 shimmering pink, white & gold stardust motes flowing inside the river.
  const dustCount = 420;
  const dustPos = new Float32Array(dustCount * 3);
  const dustCol = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  const tmpCol = new T.Color();
  for (let i = 0; i < dustCount; i++) {
    dustSeeds.push({
      u: rng(),
      speed: 0.008 + rng() * 0.011,
      lat: (rng() - 0.5) * 11.5,
      y: (rng() - 0.5) * 7.2,
      phase: rng() * TAU,
    });
    tmpCol.setHex([0xffb8d4, 0xfff5f8, 0xffe08a, 0xd8c2ff][i % 4]);
    dustCol[i * 3] = tmpCol.r;
    dustCol[i * 3 + 1] = tmpCol.g;
    dustCol[i * 3 + 2] = tmpCol.b;
  }
  const dustGeo = new T.BufferGeometry();
  const dustPosAttr = new T.BufferAttribute(dustPos, 3);
  dustGeo.setAttribute('position', dustPosAttr);
  dustGeo.setAttribute('color', new T.BufferAttribute(dustCol, 3));
  const dustMat = new T.PointsMaterial({
    map: haloMap,
    size: 1.15,
    vertexColors: true,
    fog: false,
    transparent: true,
    opacity: 0.84,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const dust = new T.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  group.add(dust);

  // 16 hero glowing 5-petal cherry blossoms: 12 concentrated along the East-to-South hero zone!
  const heroBlossoms = [];
  for (let i = 0; i < 16; i++) {
    const u = i < 12 ? 0.02 + i * 0.032 : 0.58 + (i - 12) * 0.06;
    const s = addSprite(
      T,
      group,
      blossomMap,
      i % 3 === 0 ? 0xffe6f0 : i % 3 === 1 ? 0xffb8d4 : 0xffe4a0,
      2.3 + rng() * 1.5,
      0.88,
      T.NormalBlending
    );
    heroBlossoms.push({
      s,
      u,
      speed: 0.008 + rng() * 0.005,
      lat: (rng() - 0.5) * 6.5,
      y: (rng() - 0.5) * 4.5,
      rot0: rng() * TAU,
      spin: (rng() > 0.5 ? 1 : -1) * (0.18 + rng() * 0.22),
    });
  }

  // Rose-gold & lavender Spring Aurora ribbons undulating serenely across upper flanking skies.
  const springAuroraMat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.58 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float wave = sin(uv.x * 9.5 + uTime * 0.38) * 2.8 + cos(uv.x * 16.0 - uTime * 0.26) * 1.4;
        p.z += wave * (0.35 + 0.65 * uv.y);
        p.x += sin(uv.x * 7.0 + uTime * 0.22) * 1.5 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float xFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float yFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.46, 1.0, vUv.y));
        float shimmer = 0.55 + 0.45 * sin(vUv.x * 38.0 + uTime * 0.7 + sin(vUv.x * 12.0 - uTime * 0.35) * 2.0);
        float fine = 0.7 + 0.3 * sin(vUv.x * 92.0 - uTime * 1.15);
        vec3 rose = vec3(1.0, 0.64, 0.76);
        vec3 gold = vec3(1.0, 0.85, 0.58);
        vec3 lavender = vec3(0.76, 0.62, 1.0);
        vec3 mint = vec3(0.66, 0.96, 0.90);
        vec3 col = mix(gold, rose, smoothstep(0.08, 0.48, vUv.y));
        col = mix(col, lavender, smoothstep(0.38, 0.85, vUv.y));
        col = mix(col, mint, 0.16 * shimmer * (1.0 - vUv.y));
        float a = xFade * yFade * (0.48 + 0.52 * shimmer * fine) * uOpacity;
        gl_FragColor = vec4(col, a);
      }`,
  });

  const aurora1 = new T.Mesh(
    buildCurtainGeometry(
      T,
      new T.CatmullRomCurve3([
        new T.Vector3(28, 17, -34),
        new T.Vector3(54, 19, -12),
        new T.Vector3(58, 22, 12),
        new T.Vector3(42, 24, 34),
        new T.Vector3(10, 27, 46),
      ]),
      72,
      8,
      (u) => 17 + 7 * sin(u * PI)
    ),
    springAuroraMat
  );
  const aurora2 = new T.Mesh(
    buildCurtainGeometry(
      T,
      new T.CatmullRomCurve3([
        new T.Vector3(-44, 22, 26),
        new T.Vector3(-34, 19, -12),
        new T.Vector3(-6, 26, -38),
        new T.Vector3(36, 22, -32),
      ]),
      56,
      8,
      (u) => 14 + 6 * sin(u * PI)
    ),
    springAuroraMat
  );
  group.add(aurora1, aurora2);

  const pt = new T.Vector3();
  const tan = new T.Vector3();
  const side = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const dummy = new T.Object3D();

  function riverSample(u, lat, dy, out) {
    const wrapped = ((u % 1) + 1) % 1;
    riverCurve.getPointAt(wrapped, pt);
    riverCurve.getTangentAt(wrapped, tan).normalize();
    side.crossVectors(tan, up).normalize();
    out.copy(pt).addScaledVector(side, lat);
    out.y += dy;
    return out;
  }

  function update(dt, elapsed, localElapsed, reducedMotion) {
    const t = reducedMotion ? 0 : localElapsed;
    const intro = reducedMotion ? 1 : smoothstep(0, 2.0, localElapsed);

    riverMat.uniforms.uTime.value = t;
    riverMat.uniforms.uFade.value = 0.65 + 0.35 * intro;

    springAuroraMat.uniforms.uTime.value = t * 0.9;
    springAuroraMat.uniforms.uOpacity.value = 0.56 * (0.45 + 0.55 * intro);

    // Animate 3D petals along the river.
    for (let i = 0; i < petalCount; i++) {
      const p = petalSeeds[i];
      const u = p.u + t * p.speed;
      const swayX = sin(t * 0.9 + p.sway) * 0.7;
      const swayY = cos(t * 0.7 + p.sway) * 0.55;
      riverSample(u, p.offLat + swayX, p.offY + swayY, dummy.position);
      dummy.rotation.set(
        p.rotX + t * p.spin * 0.55,
        p.rotY + t * p.spin * 0.75,
        p.rotZ + t * p.spin * 0.45
      );
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      petalMesh.setMatrixAt(i, dummy.matrix);
    }
    petalMesh.instanceMatrix.needsUpdate = true;

    // Animate river stardust.
    for (let i = 0; i < dustCount; i++) {
      const d = dustSeeds[i];
      riverSample(
        d.u + t * d.speed,
        d.lat + sin(t * 0.6 + d.phase) * 0.8,
        d.y + cos(t * 0.5 + d.phase) * 0.55,
        pt
      );
      dustPos[i * 3] = pt.x;
      dustPos[i * 3 + 1] = pt.y;
      dustPos[i * 3 + 2] = pt.z;
    }
    dustPosAttr.needsUpdate = true;

    // Hero blossoms drifting gracefully.
    for (const h of heroBlossoms) {
      riverSample(h.u + t * h.speed, h.lat, h.y + sin(t * 0.6 + h.rot0) * 0.8, h.s.position);
      h.s.material.rotation = h.rot0 + t * h.spin;
    }
  }

  update(0, 0, 0, false);
  return { group, update };
}

// ============================================================================
// 3. MIDSUMMER — Summer Solstice Twilight & Perseid Meteor Shower
// ============================================================================
function midsummer(ctx) {
  const { T, haloMap, sunPos } = ctx;
  const rng = createRng(202706);
  const group = new T.Group();
  group.name = 'spectacle_midsummer';

  // Soft feathered golden crepuscular ray texture (no circular ring / no eclipse shape).
  const rayMap = safeTex(ctx, 64, 256, (c, w, h) => {
    const horiz = c.createLinearGradient(0, 0, w, 0);
    horiz.addColorStop(0, 'rgba(255,255,255,0)');
    horiz.addColorStop(0.5, 'rgba(255,255,255,1)');
    horiz.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = horiz;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    const vert = c.createLinearGradient(0, h, 0, 0);
    vert.addColorStop(0, 'rgba(255,255,255,0)');
    vert.addColorStop(0.16, 'rgba(255,255,255,0.88)');
    vert.addColorStop(0.68, 'rgba(255,255,255,0.2)');
    vert.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = vert;
    c.fillRect(0, 0, w, h);
  });

  // Soft radial golden glow anchored at ctx.sunPos in the southwest (zero dark-centered rings!).
  const sunAnchor = new T.Group();
  sunAnchor.position.copy(sunPos);
  sunAnchor.lookAt(0, 4, 8);
  group.add(sunAnchor);

  const coreGlow = addSprite(T, sunAnchor, haloMap, 0xffeeb0, 30, 0.56);
  const outerGlow = addSprite(T, sunAnchor, haloMap, 0xffa838, 56, 0.36);

  // Subtle solar god-ray beams radiating from ctx.sunPos.
  const rayPivot = new T.Group();
  sunAnchor.add(rayPivot);
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU;
    const len = 34 + (i % 3) * 14;
    const width = 3.4 + (i % 2) * 2.2;
    const mat = new T.MeshBasicMaterial({
      map: rayMap,
      color: i % 2 ? 0xffdf7a : 0xffaa44,
      side: T.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0.28,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const geo = new T.PlaneGeometry(width, len);
    geo.translate(0, len * 0.5 + 2.5, 0);
    const mesh = new T.Mesh(geo, mat);
    mesh.rotation.z = a;
    rayPivot.add(mesh);
    return { mesh, mat, baseOp: i % 2 ? 0.32 : 0.22, phase: i * 0.9 };
  });

  // Warm painterly Summer Solstice Twilight atmospheric veil spanning the East-to-South View Sky
  // (smooth honey-amber, coral-peach, and marigold horizon glow fading naturally into summer night!).
  const twilightMat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;
      void main() {
        float xFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
        float lower = smoothstep(0.0, 0.14, vUv.y);
        float upper = pow(1.0 - smoothstep(0.14, 0.96, vUv.y), 1.55);
        float cloud = 0.72 + 0.28 * sin(vUv.x * 16.0 - uTime * 0.18 + sin(vUv.y * 8.0) * 1.4);
        float glowBand = pow(sin(clamp((vUv.x - 0.12) / 0.76, 0.0, 1.0) * 3.14159265), 1.1);
        vec3 amber = vec3(1.0, 0.68, 0.26);
        vec3 coral = vec3(1.0, 0.50, 0.36);
        vec3 gold = vec3(1.0, 0.85, 0.48);
        vec3 dusk = vec3(0.42, 0.34, 0.72);
        vec3 col = mix(amber, coral, smoothstep(0.08, 0.34, vUv.y) * 0.65);
        col = mix(col, gold, smoothstep(0.0, 0.25, 1.0 - abs(vUv.x - 0.52) * 2.1) * (1.0 - vUv.y * 0.65));
        col = mix(col, dusk, smoothstep(0.55, 0.95, vUv.y) * 0.55);
        float a = xFade * lower * upper * cloud * (0.44 + 0.22 * glowBand) * uFade;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const twilightCurve = new T.CatmullRomCurve3([
    new T.Vector3(18, 4, -44),
    new T.Vector3(52, 5, -20),
    new T.Vector3(60, 5, 8),
    new T.Vector3(46, 6, 36),
    new T.Vector3(8, 8, 52),
  ]);
  const twilightArc = new T.Mesh(
    buildCurtainGeometry(T, twilightCurve, 72, 10, (u) => 30 + 10 * sin(u * PI)),
    twilightMat
  );
  group.add(twilightArc);

  // Soft diagonal atmospheric veils (wide organic feathering, zero ring silhouette).
  const eastVeils = [
    { pos: [52, 15, 4], size: 54, color: 0xffb347, op: 0.22 },
    { pos: [44, 14, 24], size: 48, color: 0xff8c5a, op: 0.18 },
    { pos: [48, 22, -14], size: 46, color: 0xffd778, op: 0.14 },
  ].map((v, i) => {
    const s = addSprite(T, group, haloMap, v.color, v.size, v.op);
    s.position.set(...v.pos);
    return { s, baseOp: v.op, baseSize: v.size, phase: i * 1.3 };
  });

  // 7 gentle diagonal crepuscular golden sunbeams fanning upward from the warm east-south horizon.
  const shaftPivot = new T.Group();
  shaftPivot.position.set(50, 9, 10);
  shaftPivot.lookAt(0, 1.85, 12.8);
  group.add(shaftPivot);
  const shafts = Array.from({ length: 7 }, (_, i) => {
    const spread = (i - 3) * 0.2;
    const len = 36 + (i % 3) * 10;
    const width = 5.5 + (i % 2) * 3.0;
    const mat = new T.MeshBasicMaterial({
      map: rayMap,
      color: i % 2 ? 0xffe084 : 0xffb45c,
      side: T.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0.2,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const geo = new T.PlaneGeometry(width, len);
    geo.translate(0, len * 0.5, 0);
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set((i - 3) * 4.5, -2, -2);
    mesh.rotation.z = spread - 0.18;
    shaftPivot.add(mesh);
    return { mat, baseOp: i % 2 ? 0.22 : 0.16, phase: i * 0.85 };
  });

  // Warm golden-hour stardust filaments sweeping across the East-to-South hero zone & panorama.
  const filamentMat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.34 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float x = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
        float y = pow(sin(vUv.y * 3.14159265), 1.85);
        float w = 0.55 + 0.45 * sin(vUv.x * 24.0 - uTime * 0.45 + vUv.y * 3.6);
        vec3 gold = vec3(1.0, 0.84, 0.44);
        vec3 aqua = vec3(0.48, 0.96, 0.92);
        vec3 col = mix(gold, aqua, smoothstep(0.62, 1.0, vUv.y) * 0.35);
        gl_FragColor = vec4(col, x * y * w * uOpacity);
      }`,
  });
  const filCurveL = new T.CatmullRomCurve3([
    new T.Vector3(-28, 22, 46),
    new T.Vector3(14, 24, 44),
    new T.Vector3(44, 25, 22),
    new T.Vector3(52, 23, 0),
    new T.Vector3(44, 19, -22),
    new T.Vector3(16, 26, -34),
    new T.Vector3(-28, 22, -26),
  ]);
  const filCurveR = new T.CatmullRomCurve3([
    new T.Vector3(30, 30, -28),
    new T.Vector3(54, 27, -6),
    new T.Vector3(50, 18, 18),
    new T.Vector3(24, 29, 44),
    new T.Vector3(-22, 25, 42),
  ]);
  group.add(
    new T.Mesh(buildRibbonGeometry(T, filCurveL, 108, (u) => 2.6 + 1.6 * sin(u * PI)), filamentMat),
    new T.Mesh(buildRibbonGeometry(T, filCurveR, 92, (u) => 1.9 + 1.1 * sin(u * PI * 2)), filamentMat)
  );

  // Warm golden firefly / pollen stardust drifting through the East-to-South hero zone & flanks.
  const moteCount = 280;
  const motePos = new Float32Array(moteCount * 3);
  const moteCol = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  const tmpCol = new T.Color();
  for (let i = 0; i < moteCount; i++) {
    let bx, by, bz;
    if (i < 170) {
      bx = 28 + rng() * 32;
      by = 12 + rng() * 26;
      bz = -24 + rng() * 64;
    } else {
      bx = (rng() - 0.5) * 90;
      by = 18 + rng() * 26;
      bz = -38 + rng() * 78;
      if (abs(bx) < 16 && bz < 18 && by < 15) bx = 34;
    }
    moteSeeds.push({ bx, by, bz, phase: rng() * TAU, sp: 0.4 + rng() * 0.7 });
    tmpCol.setHex([0xffe07d, 0xfff6cf, 0xffaa4c, 0x7ef5e8][i % 4]);
    moteCol[i * 3] = tmpCol.r;
    moteCol[i * 3 + 1] = tmpCol.g;
    moteCol[i * 3 + 2] = tmpCol.b;
  }
  const moteGeo = new T.BufferGeometry();
  const motePosAttr = new T.BufferAttribute(motePos, 3);
  moteGeo.setAttribute('position', motePosAttr);
  moteGeo.setAttribute('color', new T.BufferAttribute(moteCol, 3));
  const motes = new T.Points(
    moteGeo,
    new T.PointsMaterial({
      map: haloMap,
      size: 1.15,
      vertexColors: true,
      fog: false,
      transparent: true,
      opacity: 0.84,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  motes.frustumCulled = false;
  group.add(motes);

  // 16 crisp Perseid Meteors — staggered so 3+ bright streaks grace East-to-South at localElapsed ~1.5-4s!
  const meteorSpecs = [
    // Opening volley right across View Sky (azimuth +72°, elevation +23°, sweeping toward South)
    { a: [44, 34, 24], b: [50, 16, -14], c: 0xffe484, period: 7.4, delay: 0.2, w: 0.56, hold: true },
    { a: [52, 31, -18], b: [42, 16, 22], c: 0x8efcff, period: 8.2, delay: 0.85, w: 0.56, hold: true },
    { a: [58, 36, 4], b: [36, 19, -22], c: 0xfff2be, period: 8.6, delay: 1.35, w: 0.52, hold: true },
    { a: [38, 34, 36], b: [54, 18, 6], c: 0xffc65c, period: 9.4, delay: 1.8, w: 0.52 },
    // Continuous East-to-South Perseid cascade
    { a: [56, 28, -24], b: [48, 13, 8], c: 0x7ef5e8, period: 9.0, delay: 2.5, w: 0.48 },
    { a: [42, 38, 14], b: [58, 22, -16], c: 0xffe27a, period: 9.8, delay: 3.1, w: 0.5 },
    { a: [50, 36, -6], b: [30, 22, 32], c: 0xffbe52, period: 10.6, delay: 4.1, w: 0.52 },
    { a: [34, 32, 42], b: [52, 19, 16], c: 0x9cf7ff, period: 11.2, delay: 4.9, w: 0.48 },
    { a: [58, 24, 24], b: [48, 12, -12], c: 0xffdf78, period: 11.8, delay: 5.7, w: 0.46 },
    { a: [46, 29, -26], b: [58, 16, 4], c: 0x5cf2e2, period: 11.4, delay: 6.4, w: 0.48 },
    // Overhead & panoramic North/West meteors
    { a: [-26, 48, -10], b: [28, 36, -24], c: 0xffe99c, period: 13.0, delay: 1.2, w: 0.5 },
    { a: [32, 46, 12], b: [-14, 34, -22], c: 0x6ef7eb, period: 13.6, delay: 3.8, w: 0.48 },
    { a: [-50, 30, -14], b: [-22, 14, -26], c: 0xffd066, period: 13.4, delay: 6.0, w: 0.44 },
    { a: [-56, 32, 24], b: [-24, 15, 6], c: 0x8ef5ff, period: 14.2, delay: 2.6, w: 0.44 },
    { a: [18, 34, 46], b: [-24, 22, 46], c: 0xffe27a, period: 14.8, delay: 7.8, w: 0.46 },
    { a: [-40, 34, 42], b: [8, 24, 46], c: 0x6cf2e4, period: 15.2, delay: 5.1, w: 0.46 },
  ];

  const meteors = meteorSpecs.map((sp) => {
    const va = new T.Vector3(...sp.a);
    const vb = new T.Vector3(...sp.b);
    const trail = createStreakTrail(T, 14, sp.w, sp.c, 0.72);
    const head = addSprite(T, group, haloMap, 0xfffce8, 2.9, 0);
    const glow = addSprite(T, group, haloMap, sp.c, 5.8, 0);
    group.add(trail.mesh);
    const sample = (t, out) => {
      out.lerpVectors(va, vb, t);
      return out;
    };
    return { sp, trail, head, glow, sample, tmp: new T.Vector3() };
  });

  function update(dt, elapsed, localElapsed, reducedMotion) {
    const t = reducedMotion ? 1.8 : localElapsed;
    const intro = reducedMotion ? 1 : smoothstep(0, 1.4, localElapsed);

    // Warm breathing glow at ctx.sunPos (no dark-centered ring).
    const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * sin(t * 0.95);
    coreGlow.scale.setScalar(28 + 6 * pulse);
    coreGlow.material.opacity = 0.5 + 0.14 * pulse;
    outerGlow.scale.setScalar(52 + 11 * pulse);
    outerGlow.material.opacity = 0.3 + 0.12 * pulse;
    rayPivot.rotation.z = t * 0.04;

    for (const r of rays) {
      r.mat.opacity = r.baseOp * (0.72 + 0.28 * sin(t * 0.95 + r.phase));
    }

    // Lush East-to-South Summer Solstice twilight & crepuscular beams.
    twilightMat.uniforms.uTime.value = t;
    twilightMat.uniforms.uFade.value = 0.65 + 0.35 * intro;
    for (const v of eastVeils) {
      v.s.material.opacity = v.baseOp * (0.85 + 0.15 * sin(t * 0.5 + v.phase)) * (0.65 + 0.35 * intro);
      v.s.scale.setScalar(v.baseSize * (0.96 + 0.06 * sin(t * 0.4 + v.phase)));
    }
    for (const sh of shafts) {
      sh.mat.opacity = sh.baseOp * (0.75 + 0.25 * sin(t * 0.65 + sh.phase)) * (0.6 + 0.4 * intro);
    }

    filamentMat.uniforms.uTime.value = t;
    filamentMat.uniforms.uOpacity.value = 0.28 + 0.08 * sin(t * 0.6);

    for (let i = 0; i < moteCount; i++) {
      const m = moteSeeds[i];
      motePos[i * 3] = m.bx + sin(t * m.sp + m.phase) * 1.4;
      motePos[i * 3 + 1] = m.by + cos(t * m.sp * 0.8 + m.phase) * 1.1;
      motePos[i * 3 + 2] = m.bz + sin(t * m.sp * 0.6 + m.phase) * 1.1;
    }
    motePosAttr.needsUpdate = true;

    // Dazzling Perseid meteor shower.
    for (const m of meteors) {
      if (reducedMotion) {
        if (!m.sp.hold) {
          m.trail.mesh.visible = false;
          m.head.visible = false;
          m.glow.visible = false;
          continue;
        }
        m.trail.mesh.visible = true;
        m.head.visible = true;
        m.glow.visible = true;
        const p = 0.6;
        m.trail.setPath(m.sample, p, 0.38, 0.72);
        m.sample(p, m.tmp);
        m.head.position.copy(m.tmp);
        m.glow.position.copy(m.tmp);
        m.head.material.opacity = 0.88;
        m.glow.material.opacity = 0.52;
        continue;
      }

      const raw = t - m.sp.delay;
      if (raw < 0) {
        m.trail.mesh.visible = false;
        m.head.visible = false;
        m.glow.visible = false;
        continue;
      }
      const cyc = (raw % m.sp.period) / m.sp.period;
      const windowLen = 0.26;
      if (cyc > windowLen) {
        m.trail.mesh.visible = false;
        m.head.visible = false;
        m.glow.visible = false;
        continue;
      }
      const p = cyc / windowLen;
      const env = sin(p * PI);
      m.trail.mesh.visible = true;
      m.head.visible = true;
      m.glow.visible = true;
      m.trail.setPath(m.sample, p, 0.38, env * 0.96);
      m.sample(p, m.tmp);
      m.head.position.copy(m.tmp);
      m.glow.position.copy(m.tmp);
      m.head.material.opacity = env * 0.98;
      m.glow.material.opacity = env * 0.66;
    }
  }

  update(0, 0, 0, false);
  return { group, update };
}

// ============================================================================
// 4. MID_AUTUMN — Giant Harvest Moon, Jade Rabbit & Moonlight Silk Ribbon
// ============================================================================
function mid_autumn(ctx) {
  const { T, haloMap } = ctx;
  const rng = createRng(202709);
  const group = new T.Group();
  group.name = 'spectacle_mid_autumn';

  // Majestic Harvest Moon centered directly in the View Sky hero zone (azimuth +72°, elevation +23°),
  // cleanly high above Saturn (38, 3.6, -12) and Dwarf Star (52, 5.2, -5.5), well clear of Ocean Planet.
  const moonCenter = new T.Vector3(48, 23.5, -2);
  const moonRadius = 7.6;

  // Painterly Harvest Moon texture with subtle craters & a delicate Jade Rabbit silhouette in the maria.
  const moonMap = safeTex(ctx, 1024, 512, (c, w, h) => {
    const base = c.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#ffe69f');
    base.addColorStop(0.45, '#ffd470');
    base.addColorStop(0.85, '#f2b14a');
    base.addColorStop(1, '#e69b3a');
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);

    // Subtle dusty golden surface mottling.
    const r = createRng(9901);
    for (let i = 0; i < 240; i++) {
      const mx = r() * w;
      const my = r() * h;
      const rad = 10 + r() * 48;
      const g = c.createRadialGradient(mx, my, 0, mx, my, rad);
      const bright = r() > 0.45;
      g.addColorStop(0, bright ? 'rgba(255,248,214,0.16)' : 'rgba(176,102,38,0.14)');
      g.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(mx, my, rad, 0, TAU);
      c.fill();
    }

    // Soft distant lunar maria on the sides.
    const mariaSpots = [
      [0.2, 0.36, 95], [0.78, 0.42, 85], [0.88, 0.62, 70], [0.12, 0.6, 75],
    ];
    for (const [ux, uy, mr] of mariaSpots) {
      const mx = ux * w;
      const my = uy * h;
      const g = c.createRadialGradient(mx, my, 8, mx, my, mr);
      g.addColorStop(0, 'rgba(155,88,36,0.3)');
      g.addColorStop(0.65, 'rgba(165,98,42,0.16)');
      g.addColorStop(1, 'rgba(165,98,42,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(mx, my, mr, 0, TAU);
      c.fill();
    }

    // Delicate lunar maria silhouette of the Jade Rabbit centered at u=0.5 (faces the porch!).
    c.save();
    c.translate(w * 0.5, h * 0.51);
    c.fillStyle = 'rgba(138, 76, 30, 0.42)';
    c.filter = 'blur(3px)';
    // Rabbit body crouching, facing left-upward.
    c.beginPath();
    c.ellipse(18, 22, 62, 46, -0.25, 0, TAU);
    c.fill();
    // Hip / haunch.
    c.beginPath();
    c.ellipse(54, 46, 40, 34, 0.25, 0, TAU);
    c.fill();
    // Head.
    c.beginPath();
    c.ellipse(-28, -22, 34, 28, -0.18, 0, TAU);
    c.fill();
    // Long graceful ears sweeping back-upward.
    c.beginPath();
    c.ellipse(-2, -72, 13, 44, 0.52, 0, TAU);
    c.fill();
    c.beginPath();
    c.ellipse(18, -62, 11, 40, 0.78, 0, TAU);
    c.fill();
    // Paws & little round tail.
    c.beginPath();
    c.ellipse(-44, 26, 18, 12, 0.4, 0, TAU);
    c.ellipse(90, 34, 18, 16, 0, 0, TAU);
    c.fill();
    // Small pestle & mortar suggestion.
    c.beginPath();
    c.ellipse(-74, 48, 26, 18, 0, 0, TAU);
    c.fill();
    c.filter = 'none';
    c.restore();

    // Subtle painterly craters with warm golden rims.
    for (let i = 0; i < 65; i++) {
      const cx = r() * w;
      const cy = 28 + r() * (h - 56);
      const cr = 3 + pow(r(), 2.4) * 18;
      const g = c.createRadialGradient(cx - cr * 0.2, cy - cr * 0.2, 0, cx, cy, cr);
      g.addColorStop(0, 'rgba(138,76,28,0.18)');
      g.addColorStop(0.75, 'rgba(138,76,28,0.12)');
      g.addColorStop(0.9, 'rgba(255,244,198,0.28)');
      g.addColorStop(1, 'rgba(255,244,198,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, cr, 0, TAU);
      c.fill();
    }
  });

  const moonPivot = new T.Group();
  moonPivot.position.copy(moonCenter);
  moonPivot.lookAt(0, 1.85, 12.8);
  group.add(moonPivot);

  const moonMesh = new T.Mesh(
    new T.SphereGeometry(moonRadius, 48, 32),
    new T.MeshBasicMaterial({
      map: moonMap,
      color: 0xfff5d8,
      fog: false,
      toneMapped: false,
    })
  );
  // Rotate so texture u=0.5 (the Jade Rabbit) faces directly down local +Z toward the porch.
  moonMesh.rotation.y = -PI * 0.5;
  moonPivot.add(moonMesh);

  // Warm layered lunar aura & delicate autumn moon-halo ring.
  const moonGlowTight = addSprite(T, moonPivot, haloMap, 0xffe8a0, moonRadius * 3.1, 0.62);
  const moonGlowWide = addSprite(T, moonPivot, haloMap, 0xffa842, moonRadius * 5.2, 0.32);

  const lunarHaloMap = safeTex(ctx, 256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 92, w / 2, h / 2, 126);
    g.addColorStop(0, 'rgba(255,230,160,0)');
    g.addColorStop(0.45, 'rgba(255,238,185,0.28)');
    g.addColorStop(0.65, 'rgba(255,205,130,0.16)');
    g.addColorStop(1, 'rgba(255,180,110,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const lunarHaloRing = new T.Mesh(
    new T.PlaneGeometry(moonRadius * 3.7, moonRadius * 3.7),
    new T.MeshBasicMaterial({
      map: lunarHaloMap,
      side: T.DoubleSide,
      fog: false,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  lunarHaloRing.position.z = -0.5;
  moonPivot.add(lunarHaloRing);

  // Painterly translucent drifting autumn cloud wisps crossing the moon's face.
  const wispMap = safeTex(ctx, 512, 160, (c, w, h) => {
    const r = createRng(5521);
    for (let i = 0; i < 20; i++) {
      const px = 65 + (i / 19) * (w - 130) + (r() - 0.5) * 28;
      const py = h * 0.5 + (r() - 0.5) * 32;
      const rx = 38 + r() * 56;
      const ry = 14 + r() * 22;
      c.save();
      c.translate(px, py);
      c.scale(1, ry / rx);
      const g = c.createRadialGradient(0, 0, 2, 0, 0, rx);
      g.addColorStop(0, 'rgba(255,232,186,0.42)');
      g.addColorStop(0.55, 'rgba(90,62,88,0.28)');
      g.addColorStop(1, 'rgba(50,36,68,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, rx, 0, TAU);
      c.fill();
      c.restore();
    }
  });

  const clouds = [
    { x0: -9, y: -2.6, z: moonRadius + 1.0, w: 21, h: 6.4, speed: 0.55, op: 0.52 },
    { x0: 8, y: 3.1, z: moonRadius + 1.4, w: 19, h: 5.5, speed: 0.42, op: 0.46 },
    { x0: -2, y: 0.6, z: moonRadius + 1.8, w: 16, h: 4.5, speed: 0.68, op: 0.34 },
    { x0: 15, y: -4.4, z: moonRadius + 0.8, w: 22, h: 6.2, speed: 0.36, op: 0.44 },
  ].map((cl, i) => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(cl.w, cl.h),
      new T.MeshBasicMaterial({
        map: wispMap,
        side: T.DoubleSide,
        fog: false,
        transparent: true,
        opacity: cl.op,
        depthWrite: false,
        toneMapped: false,
      })
    );
    mesh.position.set(cl.x0, cl.y, cl.z);
    moonPivot.add(mesh);
    return { ...cl, mesh, phase: i * 1.4 };
  });

  // Ethereal golden Chang'e silk ribbon sweeping past the Harvest Moon across the East-to-South vista!
  const silkCurve = new T.CatmullRomCurve3([
    new T.Vector3(24, 17, -34),
    new T.Vector3(42, 18, -16),
    new T.Vector3(50, 20.5, 4),
    new T.Vector3(46, 25, 22),
    new T.Vector3(26, 28, 42),
    new T.Vector3(-12, 27, 46),
    new T.Vector3(-42, 21, 24),
  ]);
  const silkMat = new T.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uv.x * 11.0 - uTime * 0.62) * 1.6 + cos(uv.x * 19.0 - uTime * 0.38) * 0.65;
        p.y += sway;
        p.z += sin(uv.x * 8.0 + uTime * 0.42) * 1.1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uFade;
      varying vec2 vUv;
      void main() {
        float ends = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float edge = pow(sin(vUv.y * 3.14159265), 1.35);
        float fold = 0.5 + 0.5 * sin(vUv.y * 12.5 + vUv.x * 18.0 - uTime * 0.9);
        float sheen = pow(0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * 1.15), 3.0);
        vec3 gold = vec3(1.0, 0.84, 0.48);
        vec3 silver = vec3(1.0, 0.96, 0.86);
        vec3 peach = vec3(1.0, 0.68, 0.44);
        vec3 col = mix(peach, gold, edge);
        col = mix(col, silver, 0.45 * sheen + 0.25 * fold);
        float a = ends * edge * (0.34 + 0.36 * fold + 0.24 * sheen) * uFade;
        gl_FragColor = vec4(col, a);
      }`,
  });
  const silkRibbon = new T.Mesh(
    buildRibbonGeometry(T, silkCurve, 112, (u) => 1.8 + 1.45 * sin(u * PI) + 0.45 * sin(u * TAU * 3)),
    silkMat
  );
  group.add(silkRibbon);

  // Shimmering golden osmanthus & autumn starlight motes along the silk ribbon.
  const moteCount = 210;
  const motePos = new Float32Array(moteCount * 3);
  const moteCol = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  const tmpCol = new T.Color();
  for (let i = 0; i < moteCount; i++) {
    moteSeeds.push({
      u: rng(),
      speed: 0.009 + rng() * 0.01,
      offY: (rng() - 0.5) * 6.5,
      offZ: (rng() - 0.5) * 5.0,
      phase: rng() * TAU,
    });
    tmpCol.setHex([0xffe08a, 0xfff4d4, 0xffaa4c, 0xff8248][i % 4]);
    moteCol[i * 3] = tmpCol.r;
    moteCol[i * 3 + 1] = tmpCol.g;
    moteCol[i * 3 + 2] = tmpCol.b;
  }
  const moteGeo = new T.BufferGeometry();
  const motePosAttr = new T.BufferAttribute(motePos, 3);
  moteGeo.setAttribute('position', motePosAttr);
  moteGeo.setAttribute('color', new T.BufferAttribute(moteCol, 3));
  const motes = new T.Points(
    moteGeo,
    new T.PointsMaterial({
      map: haloMap,
      size: 0.95,
      vertexColors: true,
      fog: false,
      transparent: true,
      opacity: 0.85,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  motes.frustumCulled = false;
  group.add(motes);

  // Drifting warm russet, amber, crimson-gold, and golden-brown autumn leaves framing the Harvest Moon.
  const leafOutline = [
    [0, 1], [0.22, 0.42], [0.62, 0.68], [0.52, 0.12], [1, 0.2],
    [0.78, -0.18], [0.88, -0.38], [0.1, -0.62], [0, -1],
    [-0.1, -0.62], [-0.88, -0.38], [-0.78, -0.18], [-1, 0.2],
    [-0.52, 0.12], [-0.62, 0.68], [-0.22, 0.42],
  ];
  const leafMap = safeTex(ctx, 128, 128, (c, w, h) => {
    c.translate(w / 2, h / 2);
    const g = c.createLinearGradient(0, -52, 0, 52);
    g.addColorStop(0, 'rgba(255,235,195,1)');
    g.addColorStop(0.5, 'rgba(255,205,155,0.98)');
    g.addColorStop(1, 'rgba(205,135,88,0.96)');
    c.fillStyle = g;
    c.beginPath();
    leafOutline.forEach(([x, y], i) => {
      const px = x * 52;
      const py = -y * 52;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    });
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(130,68,28,0.55)';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(0, 48);
    c.lineTo(0, -44);
    c.moveTo(0, 12);
    c.lineTo(-26, -12);
    c.moveTo(0, 12);
    c.lineTo(26, -12);
    c.moveTo(0, -8);
    c.lineTo(-22, -26);
    c.moveTo(0, -8);
    c.lineTo(22, -26);
    c.stroke();
  });

  const leafGeo = new T.PlaneGeometry(1.15, 1.15, 2, 2);
  const lpAttr = leafGeo.attributes.position;
  for (let i = 0; i < lpAttr.count; i++) {
    const lx = lpAttr.getX(i);
    const ly = lpAttr.getY(i);
    lpAttr.setZ(i, 0.16 * (lx * lx - ly * ly * 0.35));
  }
  leafGeo.computeVertexNormals();

  const leafCount = 110;
  const leafMesh = new T.InstancedMesh(
    leafGeo,
    new T.MeshBasicMaterial({
      map: leafMap,
      side: T.DoubleSide,
      fog: false,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.9,
    }),
    leafCount
  );
  leafMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  leafMesh.frustumCulled = false;
  group.add(leafMesh);

  const leafColors = [0xc44b24, 0xd97324, 0xb87c2c, 0xa83226, 0xe3a63e];
  const leafSeeds = Array.from({ length: leafCount }, (_, i) => {
    leafMesh.setColorAt(i, new T.Color(leafColors[i % leafColors.length]));
    // Frame the East-to-South flanking sky perimeter around the Harvest Moon without covering its face.
    let bx, by, bz;
    if (i < 75) {
      const ang = (rng() - 0.5) * 1.95; // spread east-to-south
      const dist = 34 + rng() * 24;
      bx = dist * cos(ang * 0.65);
      bz = dist * sin(ang);
      by = 12 + rng() * 24;
      // Gently part leaves around the moon center (48, 23.5, -2).
      if (hypot(bx - 48, by - 23.5, bz + 2) < 11.5) {
        bx += bx >= 48 ? 10 : -10;
        by += by >= 23.5 ? 5 : -5;
      }
    } else {
      bx = (rng() - 0.5) * 90;
      by = 14 + rng() * 28;
      bz = -36 + rng() * 76;
    }
    if (abs(bx) < 16 && bz < 18 && by < 15) bx = bx < 0 ? -24 : 26;
    return {
      bx,
      by,
      bz,
      fall: 0.7 + rng() * 0.85,
      drift: 0.5 + rng() * 0.8,
      phase: rng() * TAU,
      scale: 0.72 + rng() * 0.72,
      rotX: rng() * TAU,
      rotY: rng() * TAU,
      rotZ: rng() * TAU,
      spin: (rng() > 0.5 ? 1 : -1) * (0.45 + rng() * 0.85),
    };
  });

  const pt = new T.Vector3();
  const leafDummy = new T.Object3D();

  function update(dt, elapsed, localElapsed, reducedMotion) {
    const t = reducedMotion ? 0 : localElapsed;
    const intro = reducedMotion ? 1 : smoothstep(0, 1.8, localElapsed);

    // Gentle lunar aura breathing.
    const breath = reducedMotion ? 0.5 : 0.5 + 0.5 * sin(t * 0.55);
    moonGlowTight.material.opacity = (0.52 + 0.12 * breath) * (0.55 + 0.45 * intro);
    moonGlowWide.material.opacity = (0.26 + 0.08 * breath) * (0.55 + 0.45 * intro);
    lunarHaloRing.material.opacity = (0.58 + 0.16 * breath) * (0.5 + 0.5 * intro);

    // Wispy autumn clouds gliding softly across the moon's face.
    for (const cl of clouds) {
      if (reducedMotion) {
        cl.mesh.position.x = cl.x0;
      } else {
        const span = 28;
        cl.mesh.position.x = ((((cl.x0 + t * cl.speed) + span * 0.5) % span) + span) % span - span * 0.5;
      }
      cl.mesh.position.y = cl.y + sin(t * 0.25 + cl.phase) * 0.35;
      cl.mesh.material.opacity = cl.op * (0.78 + 0.22 * sin(t * 0.35 + cl.phase));
    }

    silkMat.uniforms.uTime.value = t;
    silkMat.uniforms.uFade.value = 0.55 + 0.45 * intro;

    for (let i = 0; i < moteCount; i++) {
      const m = moteSeeds[i];
      const u = ((m.u + t * m.speed) % 1 + 1) % 1;
      silkCurve.getPointAt(u, pt);
      motePos[i * 3] = pt.x + sin(t * 0.5 + m.phase) * 0.9;
      motePos[i * 3 + 1] = pt.y + m.offY + cos(t * 0.45 + m.phase) * 0.7;
      motePos[i * 3 + 2] = pt.z + m.offZ;
    }
    motePosAttr.needsUpdate = true;

    // Gentle tumbling autumn leaves drifting along the sky perimeter.
    for (let i = 0; i < leafCount; i++) {
      const l = leafSeeds[i];
      const yRange = 28;
      const y = 12 + ((((l.by - 12) - t * l.fall) % yRange) + yRange) % yRange;
      leafDummy.position.set(
        l.bx + sin(t * l.drift + l.phase) * 2.2,
        y,
        l.bz + cos(t * l.drift * 0.8 + l.phase) * 2.4
      );
      leafDummy.rotation.set(
        l.rotX + t * l.spin * 0.55,
        l.rotY + t * l.spin * 0.7,
        l.rotZ + t * l.spin * 0.4
      );
      leafDummy.scale.setScalar(l.scale);
      leafDummy.updateMatrix();
      leafMesh.setMatrixAt(i, leafDummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  }

  update(0, 0, 0, false);
  return { group, update };
}

// ============================================================================
// 5. WINTER_LIGHTS — Pure Seamless Aurora Borealis
// ============================================================================
function winter_lights(ctx) {
  const { T, haloMap } = ctx;
  const rng = createRng(202712);
  const group = new T.Group();
  group.name = 'spectacle_winter_lights';

  function makeAuroraMaterial(phaseShift, opacityBase, violetBias) {
    return new T.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
      uniforms: {
        uTime: { value: 0 },
        uFade: { value: 1 },
        uPhase: { value: phaseShift },
        uOpacity: { value: opacityBase },
        uViolet: { value: violetBias },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float sway = sin(uv.x * 10.5 + uTime * 0.38 + uPhase) * 3.6
            + cos(uv.x * 21.0 - uTime * 0.29 + uPhase * 0.7) * 1.55;
          p.z += sway * (0.28 + 0.72 * uv.y);
          p.x += cos(uv.x * 8.0 + uTime * 0.24 - uPhase * 0.5) * 2.0 * uv.y;
          p.y += sin(uv.x * 6.5 + uTime * 0.2 + uPhase) * 1.1;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uFade;
        uniform float uPhase;
        uniform float uOpacity;
        uniform float uViolet;
        varying vec2 vUv;
        void main() {
          // Generous horizontal feathering eliminates any straight curtain edge cutoffs.
          float xFade = smoothstep(0.0, 0.22, vUv.x) * (1.0 - smoothstep(0.78, 1.0, vUv.x));
          float lowerEdge = smoothstep(0.0, 0.16, vUv.y);
          float upperFade = pow(1.0 - smoothstep(0.18, 1.0, vUv.y), 1.38);
          float rays1 = 0.5 + 0.5 * sin(vUv.x * 48.0 + uTime * 0.6 + uPhase + sin(vUv.x * 13.0 - uTime * 0.28) * 2.5);
          float rays2 = 0.5 + 0.5 * sin(vUv.x * 104.0 - uTime * 0.88 - uPhase * 1.3 + vUv.y * 1.3);
          float curtain = lowerEdge * upperFade * (0.34 + 0.5 * pow(rays1, 1.35) + 0.22 * rays2);
          vec3 emerald = vec3(0.14, 1.0, 0.64);
          vec3 cyan = vec3(0.18, 0.88, 1.0);
          vec3 sapphire = vec3(0.16, 0.42, 0.98);
          vec3 violet = vec3(0.68, 0.34, 0.96);
          vec3 roseTip = vec3(0.86, 0.38, 0.78);
          vec3 col = mix(emerald, cyan, smoothstep(0.06, 0.34, vUv.y));
          col = mix(col, sapphire, smoothstep(0.32, 0.66, vUv.y));
          col = mix(col, violet, smoothstep(0.56, 0.88, vUv.y) * (0.65 + 0.35 * uViolet));
          col = mix(col, roseTip, smoothstep(0.76, 1.0, vUv.y) * (0.32 + 0.22 * uViolet));
          gl_FragColor = vec4(col, curtain * uOpacity * uFade);
        }`,
    });
  }

  const auroraFront = makeAuroraMaterial(0.0, 0.78, 0.25);
  const auroraBack = makeAuroraMaterial(2.2, 0.56, 0.95);

  // 5 sweeping seamless Northern Lights curtain arcs centered across the East-to-South hero zone
  // and curving gracefully across the full dome with zero abrupt horizontal endings.
  const curtainSpecs = [
    {
      mat: auroraFront, segs: 84, height: (u) => 22 + 8 * sin(u * PI),
      pts: [
        new T.Vector3(10, 12, -48),
        new T.Vector3(38, 13, -32),
        new T.Vector3(56, 14, -8),
        new T.Vector3(54, 15, 18),
        new T.Vector3(36, 18, 40),
        new T.Vector3(2, 22, 52),
      ],
    },
    {
      mat: auroraBack, segs: 76, height: (u) => 26 + 8 * sin(u * PI),
      pts: [
        new T.Vector3(24, 16, -42),
        new T.Vector3(56, 18, -16),
        new T.Vector3(64, 19, 8),
        new T.Vector3(48, 22, 34),
        new T.Vector3(12, 25, 48),
      ],
    },
    {
      mat: auroraFront, segs: 60, height: (u) => 18 + 6 * sin(u * PI),
      pts: [
        new T.Vector3(34, 21, -24),
        new T.Vector3(49, 22, 2),
        new T.Vector3(42, 24, 26),
        new T.Vector3(18, 27, 42),
      ],
    },
    {
      mat: auroraBack, segs: 52, height: (u) => 22 + 6 * sin(u * PI),
      pts: [
        new T.Vector3(-56, 15, -24),
        new T.Vector3(-22, 21, -46),
        new T.Vector3(22, 18, -44),
      ],
    },
    {
      mat: auroraFront, segs: 52, height: (u) => 20 + 6 * sin(u * PI),
      pts: [
        new T.Vector3(-56, 14, 30),
        new T.Vector3(-48, 13, 0),
        new T.Vector3(-34, 18, -32),
      ],
    },
  ];
  for (const spec of curtainSpecs) {
    const curve = new T.CatmullRomCurve3(spec.pts);
    const mesh = new T.Mesh(
      buildCurtainGeometry(T, curve, spec.segs, 10, spec.height),
      spec.mat
    );
    group.add(mesh);
  }

  // Glistening polar diamond-dust ice sparkles drifting softly through the winter stars.
  const moteCount = 320;
  const motePos = new Float32Array(moteCount * 3);
  const moteCol = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  const tmpCol = new T.Color();
  for (let i = 0; i < moteCount; i++) {
    const bx = i < 160 ? 22 + rng() * 44 : (rng() - 0.5) * 116;
    const by = 10 + rng() * 42;
    const bz = i < 160 ? -34 + rng() * 78 : -48 + rng() * 96;
    const safeX = abs(bx) < 16 && bz < 18 && by < 15 ? (bx < 0 ? -24 : 26) : bx;
    moteSeeds.push({ bx: safeX, by, bz, phase: rng() * TAU, fall: 0.35 + rng() * 0.65 });
    tmpCol.setHex([0xebfbff, 0x8beeff, 0x58ffb6, 0xc2a8ff][i % 4]);
    moteCol[i * 3] = tmpCol.r;
    moteCol[i * 3 + 1] = tmpCol.g;
    moteCol[i * 3 + 2] = tmpCol.b;
  }
  const moteGeo = new T.BufferGeometry();
  const motePosAttr = new T.BufferAttribute(motePos, 3);
  moteGeo.setAttribute('position', motePosAttr);
  moteGeo.setAttribute('color', new T.BufferAttribute(moteCol, 3));
  const motes = new T.Points(
    moteGeo,
    new T.PointsMaterial({
      map: haloMap,
      size: 0.95,
      vertexColors: true,
      fog: false,
      transparent: true,
      opacity: 0.82,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  motes.frustumCulled = false;
  group.add(motes);

  function update(dt, elapsed, localElapsed, reducedMotion) {
    const t = reducedMotion ? 0 : localElapsed;
    const intro = reducedMotion ? 1 : smoothstep(0, 1.6, localElapsed);

    auroraFront.uniforms.uTime.value = t;
    auroraFront.uniforms.uFade.value = 0.58 + 0.42 * intro;
    auroraBack.uniforms.uTime.value = t * 0.72;
    auroraBack.uniforms.uFade.value = 0.54 + 0.46 * intro;

    for (let i = 0; i < moteCount; i++) {
      const m = moteSeeds[i];
      const drift = reducedMotion ? 0 : t * m.fall;
      const yRange = 42;
      const y = 10 + ((((m.by - 10) - drift) % yRange) + yRange) % yRange;
      motePos[i * 3] = m.bx + sin(t * 0.55 + m.phase) * 1.1;
      motePos[i * 3 + 1] = y;
      motePos[i * 3 + 2] = m.bz + cos(t * 0.45 + m.phase) * 0.8;
    }
    motePosAttr.needsUpdate = true;
  }

  update(0, 0, 0, false);
  return { group, update };
}

export const SEASONAL_SPECTACLES = {
  holi,
  easter_sakura,
  midsummer,
  mid_autumn,
  winter_lights,
};
