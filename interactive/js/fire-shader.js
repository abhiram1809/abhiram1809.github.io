import * as THREE from '../vendor/three.module.min.js';

const noise = /* glsl */ `
  float hash(vec2 p) {
    vec3 p3 = fract(p.xyx * vec3(.1031, .1030, .0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 cell = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(cell), hash(cell + vec2(1,0)), f.x),
               mix(hash(cell + vec2(0,1)), hash(cell + 1.), f.x), f.y);
  }
  float fbm(vec2 p) {
    return .57 * noise2(p) + .29 * noise2(p * 2.13 + 17.) + .14 * noise2(p * 4.31 + 31.);
  }
`;

const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const bark = /* glsl */ `
  varying vec3 vPos;
  uniform float time;
  ${noise}
  void main() {
    vec2 grain = vec2((vPos.x + vPos.z * .5) * 37., vPos.y * 7.);
    float charcoal = fbm(grain);
    float seams = abs(noise2(grain + 1.65 * charcoal) - .51);
    if (abs(vPos.y) > .4999) {
      float rings = length(vPos.xz) * 200. + 2. * charcoal;
      charcoal *= .74 + .32 * sin(rings);
      seams = abs(sin(3. * atan(vPos.x, vPos.z) + charcoal)) * .41;
    }
    float cracks = 1. - smoothstep(.012, .074, seams);
    float heat = .82 + .18 * sin(time * 3. + grain.x * 2.);
    float under = 1. - smoothstep(-.10, .044, vPos.z);
    vec3 wood = vec3(.016,.006,.004) * (.25 + charcoal * 2.);
    vec3 coal = vec3(1., .092, .004) * heat * (cracks * (.12 + under) + .22 * under * charcoal);
    gl_FragColor = vec4(wood + coal, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const flames = /* glsl */ `
  varying vec2 vUv;
  uniform float time, seed;
  ${noise}
  void main() {
    float h = vUv.y;
    float t = time * (1.48 + .17 * sin(seed));
    vec2 flow = vec2(vUv.x * 4.2 + seed, h * 2.7 - t);
    float curl = fbm(flow * .73 + vec2(t * .13, 0.)) - .5;
    float x = 2. * vUv.x - 1. + curl * (.35 + h) + .09 * h * sin(t * 2.8 + seed);
    float tongues = fbm(flow * vec2(1.61, 1.1) + vec2(1.55 * curl, 0.));
    float field = .86 - h - .88 * abs(x) + (tongues - .5) * (1.33 + .22 * h);
    float mask = smoothstep(.0, .105, field) * smoothstep(0., .1, h)
               * (1. - smoothstep(.73, 1., h)) * smoothstep(0., .11, min(vUv.x, 1.-vUv.x));
    vec3 color = mix(vec3(.53,.012,.001), vec3(1.,.21,.006), smoothstep(0., .34, field));
    color = mix(color, vec3(1.,.79,.27), smoothstep(.35, .72, field));
    color = mix(color, vec3(1.,.97,.71), smoothstep(.74, .97, field));
    gl_FragColor = vec4(color, mask * (.32 + .23 * tongues));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Integrate luminous gas along the camera ray through a unit sphere. Transform
// the eye into local coordinates to preserve depth when the hearth is scaled.
const coreVertex = /* glsl */ `
  varying vec3 vOrigin, vEntry;
  void main() {
    vOrigin = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz;
    vEntry = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;
const coreFragment = /* glsl */ `
  varying vec3 vOrigin, vEntry;
  uniform float time;
  ${noise}
  void main() {
    vec3 ray = normalize(vEntry - vOrigin);
    float span = max(0., -2. * dot(vEntry, ray));
    float light = 0.;
    for (int i=0; i<9; ++i) {
      vec3 p = vEntry + ray * span * ((float(i) + .5) / 9.);
      float plume = noise2(vec2(2.3*p.x + p.z, p.y * 1.7 - time*2.));
      p.x += .28 * (plume - .5);
      float d = dot(p,p) + .32 * p.y + .44 * (plume - .5);
      light += max(0., .78 - d);
    }
    light = clamp(light * span * .13, 0., 1.);
    gl_FragColor = vec4(mix(vec3(1.,.17,.005), vec3(1.,.94,.47), light), .82 * light);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const wisps = /* glsl */ `
  varying vec2 vUv;
  uniform float time;
  ${noise}
  void main() {
    float h = vUv.y;
    vec2 p = vec2(vUv.x * 3., h * 2.7 - time * .47);
    float drift = fbm(p * .79) - .5;
    float x = vUv.x - .5 + drift * (.54 + .4*h);
    float veil = smoothstep(.36, .75, fbm(p * 1.7 + drift * 2.));
    float fade = smoothstep(0., .26, h) * (1. - smoothstep(.31, 1., h));
    gl_FragColor = vec4(.29,.255,.23, .125 * veil * fade * (1. - smoothstep(.02,.32,abs(x))));
    #include <colorspace_fragment>
  }
`;

const sparkVertex = /* glsl */ `
  uniform float time;
  attribute vec3 drift;
  varying float life;
  void main() {
    life = fract(drift.x + time * drift.y);
    vec3 p = position;
    float curl = 6.28 * drift.x + life * 6.;
    p.x += life * (.15 * sin(curl + time) - .40 * p.x);
    p.z += .095 * life * cos(curl * 1.2);
    p.y += life * (1.02 + drift.z * .55);
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((6. + 12.*drift.z) * (1. - .63*life) / max(.01,-view.z), 1., 10.);
  }
`;
const sparkFragment = /* glsl */ `
  varying float life;
  void main() {
    float glow = 1. - smoothstep(.04, .50, length(gl_PointCoord - .5));
    float opacity = smoothstep(0., .08, life) * (1. - smoothstep(.34,1.,life));
    gl_FragColor = vec4(1., .34 * (1.-life) + .045, .008, glow * opacity);
    #include <colorspace_fragment>
  }
`;

export function createFireplaceFire(options = {}) {
  const { scale = 1, intensity = 4.2 } = options;
  const group = new THREE.Group();
  group.name = 'Fireplace';
  group.scale.setScalar(scale);
  const time = { value: 0 };
  const luminous = {
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide, forceSinglePass: true,
  };
  function mesh(geometry, material, x, y, z) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    group.add(obj);
    return obj;
  }

  // The local +Z face of the bark points up, keeping the hot seams underneath.
  const timber = new THREE.CylinderGeometry(.083, .107, 1, 11);
  const char = new THREE.ShaderMaterial({ uniforms: { time }, vertexShader: surfaceVertex, fragmentShader: bark });
  function log(x, y, z, length, yaw, pitch) {
    const wood = mesh(timber, char, x, y, z);
    wood.rotation.set(-Math.PI / 2, yaw, pitch, 'YXZ');
    wood.scale.y = length;
  }
  for (const side of [-1, 1]) {
    log(0, .119, side * .197, 1.25, Math.PI / 2 + side * .095, 0);
    log(side * .319, .267, 0, .73, side * .27, 0);
  }
  log(0, .393, -.006, 1.025, Math.PI / 2 - .11, 0);

  const coals = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      uniform float time;
      varying vec3 colorOut;
      void main() {
        vec4 p = instanceMatrix * vec4(position,1.);
        float pulse = sin(2.8*time + p.x*12. + p.z*21.);
        float heat = .36 + .25*pulse + .24*normal.y;
        colorOut = mix(vec3(.024,.003,.001), vec3(1.,.13,.002), smoothstep(.08,.73,heat));
        gl_Position = projectionMatrix * modelViewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 colorOut;
      void main() {
        gl_FragColor = vec4(colorOut,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), 64);
  const coal = new THREE.Object3D();
  const random = Math.random;
  for (let i = 0; i < coals.count; i++) {
    coal.position.set((i % 8 - 3.5) * .157 + .056 * random(), .038 + .023 * random(), (Math.floor(i / 8) - 3.5) * .092);
    coal.rotation.set(random(), random() * 3, random());
    coal.scale.set(.069 + .048 * random(), .037 + .019 * random(), .047 + .031 * random());
    coal.updateMatrix();
    coals.setMatrixAt(i, coal.matrix);
  }
  group.add(coals);

  const plane = new THREE.PlaneGeometry(1, 1);
  function flame(x, y, z, width, height, yaw, seed) {
    const sheet = mesh(plane, new THREE.ShaderMaterial({
      ...luminous, uniforms: { time, seed: { value: seed } },
      vertexShader: surfaceVertex, fragmentShader: flames,
    }), x, y, z);
    sheet.scale.set(width, height, 1);
    sheet.rotation.y = yaw;
  }
  flame(0, .729, -.145, 1.49, 1.31, .04, 1);
  flame(-.27, .593, .107, .86, .98, -.71, 11);
  flame(.25, .627, .152, .93, 1.09, .74, 21);
  flame(-.05, .795, .07, .76, 1.24, 1.57, 31);
  flame(.02, .56, .277, 1.24, .94, -.06, 41);
  const core = mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.ShaderMaterial({
    ...luminous, uniforms: { time }, vertexShader: coreVertex, fragmentShader: coreFragment,
  }), 0, .452, .069);
  core.scale.set(.5, .445, .295);
  const smoke = mesh(plane, new THREE.ShaderMaterial({
    uniforms: { time }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    forceSinglePass: true, vertexShader: surfaceVertex, fragmentShader: wisps,
  }), 0, 1.135, -.097);
  smoke.scale.set(1.23, 1.57, 1);
  smoke.renderOrder = -1;

  const particles = new THREE.BufferGeometry();
  const points = [], drift = [];
  for (let i = 0; i < 90; i++) {
    points.push((random() - .5) * 1.13, .14 + random() * .23, (random() - .5) * .51);
    drift.push(random(), .32 + random() * .6, random());
  }
  particles.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  particles.setAttribute('drift', new THREE.Float32BufferAttribute(drift, 3));
  particles.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.25);
  group.add(new THREE.Points(particles, new THREE.ShaderMaterial({
    ...luminous, uniforms: { time }, vertexShader: sparkVertex, fragmentShader: sparkFragment,
  })));

  const light = new THREE.PointLight(0xff9c46, intensity, 6.5, 2);
  const bounce = new THREE.PointLight(0xff5c24, intensity * .33, 3.8, 2);
  group.add(light, bounce);
  function update(dt, elapsed, draft = 0) {
    const t = time.value = elapsed ?? time.value + dt;
    const flicker = .106 * Math.sin(t * 6.3) + .061 * Math.sin(t * 14.7 + Math.sin(t * 5.4)) + .042 * Math.sin(t * 31.5);
    const gust = Math.max(0, Math.min(1, draft));
    light.intensity = intensity * (1 + flicker + gust * .22);
    light.position.set(.059 * Math.sin(t * 5.3) + gust * .11, .645 + .27 * flicker, .24 + .025 * Math.sin(t * 7.3));
    bounce.intensity = intensity * (.33 + flicker * .15 + .034 * Math.sin(t * 3.9));
    bounce.position.set(.086 * Math.cos(t * 4.7) + gust * .08, .215 + flicker * .1, .518 + .022 * Math.cos(t * 3.7));
    smoke.rotation.z = -gust * .16 * Math.sin(t * 4.2 + 1.1);
    smoke.position.x = gust * .12;
  }
  update(0, 0);
  return { group, light, update };
}
