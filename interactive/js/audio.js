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

  function playDoor(action = 'push') {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    // Crisp brass latch turn click before the door swings.
    burst(master, t, action === 'pull' ? 1950 : 1480, 0.17, 0.065);
    note(t, action === 'pull' ? 340 : 275, 130, 0.095, 0.085);
    const hinge = note(t + 0.06, action === 'pull' ? 168 : 146, action === 'pull' ? 96 : 84, 0.072, 0.64, 'triangle', 0.1);
    const wobble = context.createOscillator();
    wobble.frequency.value = action === 'pull' ? 14.5 : 12.5;
    wobble.connect(gain(hinge.frequency, 5));
    wobble.start(t);
    wobble.stop(t + 0.72);
    note(t + 0.095, 310, 175, 0.026, 0.56, 'sine', 0.12);
    burst(master, t + 0.54, 960, 0.13, 0.095);
    note(t + 0.55, 126, 64, 0.118, 0.19);
  }

  function playInteract() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    note(t, 523.25, 523.25, 0.113, 0.47);
    note(t, 2093, 2093, 0.018, 0.125);
    note(t + 0.054, 784, 784, 0.052, 0.56);
  }

  function playCardPickup() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    // Soft lanyard clip snap + crisp laminated card flick.
    burst(master, t, 2450, 0.14, 0.055, 'bandpass');
    note(t + 0.015, 620, 940, 0.055, 0.09, 'triangle', 0.005);
    burst(master, t + 0.045, 1550, 0.11, 0.075, 'highpass');
  }

  function playCardPutDown() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    burst(master, t, 1700, 0.1, 0.055, 'bandpass');
    note(t + 0.02, 540, 320, 0.052, 0.1, 'triangle', 0.006);
  }

  function playFootstep(surface = 'wood', stepIndex = 0) {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    const alt = stepIndex % 2 === 0 ? 1 : 0.93;
    const jitter = 0.96 + Math.random() * 0.08;
    if (surface === 'stone') {
      // Crisp stone porch step (heel strike + dry grit tap).
      note(t, 155 * alt * jitter, 62, 0.155, 0.11, 'triangle', 0.004);
      burst(master, t, 1180 * jitter, 0.21, 0.075, 'bandpass');
      burst(master, t + 0.024, 520 * jitter, 0.12, 0.08, 'lowpass');
    } else if (surface === 'carpet') {
      // Muffled soft rug step along the Main Hall runner.
      note(t, 92 * alt * jitter, 42, 0.13, 0.12, 'sine', 0.012);
      burst(master, t, 310 * jitter, 0.14, 0.11, 'lowpass');
    } else {
      // Warm resonant hardwood floorboard heel-toe step.
      note(t, 134 * alt * jitter, 51, 0.18, 0.14, 'sine', 0.006);
      note(t + 0.014, 240 * alt * jitter, 115, 0.052, 0.065, 'triangle', 0.004);
      burst(master, t, 640 * jitter, 0.19, 0.105, 'lowpass');
    }
  }

  return {
    unlock,
    setMuted,
    isMuted: () => muted,
    updateFireplaceDistance,
    playDoor,
    playInteract,
    playCardPickup,
    playCardPutDown,
    playFootstep,
  };
}
