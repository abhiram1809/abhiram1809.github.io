// No context or source nodes are created until unlock() runs in a user gesture.
export function createAudioEngine() {
  let context, master, fireplace, whiteNoise;
  let muted = false;
  let distance = 5;

  function gain(output, level) {
    const node = context.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  }

  function filter(output, type, frequency, q = 0.7) {
    const node = context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(output);
    return node;
  }

  function noiseBuffer(seconds, brown = false) {
    const buffer = context.createBuffer(1, Math.ceil(seconds * context.sampleRate), context.sampleRate);
    const samples = buffer.getChannelData(0);
    let value = 0;
    for (let i = 0; i < samples.length; i++) {
      const white = Math.random() * 2 - 1;
      value = brown ? value * 0.992 + white * 0.072 : white;
      samples[i] = value;
    }
    // Bring the loop seam to a zero crossing.
    for (let i = 0; i < 128; i++) {
      samples[i] *= i / 128;
      samples[samples.length - i - 1] *= i / 128;
    }
    return buffer;
  }

  function envelope(output, start, attack, duration, peak) {
    const level = gain(output, 0);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(peak, start + attack);
    level.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    return level;
  }

  function note(start, from, to, volume, duration, type = 'sine', attack = 0.004) {
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + duration);
    osc.connect(envelope(master, start, attack, duration, volume));
    osc.start(start);
    osc.stop(start + duration);
    return osc;
  }

  function burst(output, start, frequency, level, duration, type = 'bandpass') {
    const src = context.createBufferSource();
    src.buffer = whiteNoise;
    src.connect(filter(envelope(output, start, 0.001, duration, level), type, frequency));
    src.start(start, Math.random() * (whiteNoise.duration - duration), duration);
    return src;
  }

  function nearFire() {
    return 1 / (1 + (distance / 3.8) ** 2);
  }

  // Queue one pop at a time on the audio clock, including occasional doubles.
  function crackle() {
    if (context.state === 'closed') return;
    const start = context.currentTime + 0.055 + Math.random() ** 2 * 0.83;
    const pop = burst(fireplace, start, 1400 + Math.random() * 3100,
      0.026 + Math.random() ** 3 * 0.145, 0.026 + Math.random() * 0.105, 'highpass');
    if (Math.random() < 0.28) burst(fireplace, start + 0.04, 2700, 0.04, 0.044, 'highpass');
    pop.onended = crackle;
  }

  function startHearth() {
    fireplace = gain(master, nearFire());
    whiteNoise = noiseBuffer(1);
    const rumble = context.createBufferSource();
    rumble.buffer = noiseBuffer(5.37, true);
    rumble.loop = true;
    const bed = gain(fireplace, 0.185);
    rumble.connect(filter(filter(bed, 'lowpass', 720), 'highpass', 55));
    const swell = context.createOscillator();
    swell.frequency.value = 0.31;
    swell.connect(gain(bed.gain, 0.033));
    swell.start();
    rumble.start();
    crackle();
  }

  async function unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return false;
    try {
      if (!context || context.state === 'closed') {
        context = new Audio();
        master = gain(context.destination, 0);
        startHearth();
        master.gain.setTargetAtTime(muted ? 0 : 0.63, context.currentTime, 0.09);
      }
      if (context.state !== 'running') await context.resume();
      return context.state === 'running';
    } catch {
      // A browser may refuse the first gesture. A later gesture can retry.
      return false;
    }
  }

  function updateFireplaceDistance(dist) {
    if (Number.isNaN(dist) || typeof dist !== 'number') return;
    const next = Math.max(0, dist);
    if (next === distance) return;
    distance = next;
    if (fireplace) fireplace.gain.setTargetAtTime(nearFire(), context.currentTime, 0.18);
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.63, context.currentTime, 0.022);
  }

  function playDoor() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    burst(master, t, 1460, 0.15, 0.09);
    note(t, 290, 122, 0.089, 0.088);
    const hinge = note(t + 0.046, 152, 89, 0.065, 0.66, 'triangle', 0.115);
    const wobble = context.createOscillator();
    wobble.frequency.value = 13;
    wobble.connect(gain(hinge.frequency, 5));
    wobble.start(t);
    wobble.stop(t + 0.71);
    note(t + 0.085, 310, 175, 0.024, 0.57, 'sine', 0.13);
    burst(master, t + 0.54, 960, 0.126, 0.097);
    note(t + 0.55, 126, 64, 0.114, 0.19);
  }

  function playInteract() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    note(t, 523.25, 523.25, 0.113, 0.47);
    note(t, 2093, 2093, 0.018, 0.125);
    note(t + 0.054, 784, 784, 0.052, 0.56);
  }

  function playFootstep() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    note(t, 117 + 15 * Math.random(), 49, 0.081, 0.143, 'sine', 0.009);
    burst(master, t, 420 + 160 * Math.random(), 0.128, 0.125, 'lowpass');
  }

  return { unlock, setMuted, isMuted: () => muted, updateFireplaceDistance, playDoor, playInteract, playFootstep };
}
