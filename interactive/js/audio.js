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
    if (surface === 'leaves') {
      // The heel compresses the litter, then the dry edges snap and brush past.
      note(t, 132 * alt * jitter, 53, 0.11, 0.13, 'triangle', 0.006);
      burst(master, t, 430, 0.12, 0.095, 'lowpass');
      const paper = filter(master, 'bandpass', 4200 * jitter, 0.9);
      paper.frequency.setValueAtTime(4200 * jitter, t);
      paper.frequency.exponentialRampToValueAtTime(1150, t + 0.16);
      burst(paper, t, 960, 0.17, 0.19, 'highpass');
      const snaps = 3 + Math.floor(3 * Math.random());
      for (let i = 0; i < snaps; i++) {
        const start = t + 0.085 * (i + Math.random()) / snaps;
        burst(master, start, 2300 + 3400 * Math.random(), 0.065 + 0.055 * Math.random(),
          0.017 + 0.026 * Math.random(), i % 2 ? 'highpass' : 'bandpass');
      }
    } else if (surface === 'stone') {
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

  function playRotaryDial(digits = 5) {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    // Soft mechanical wind-up + spring return ratchet clicks.
    burst(master, t, 1900, 0.075, 0.05, 'bandpass');
    const clicks = Math.max(3, Math.min(8, digits));
    for (let i = 0; i < clicks; i++) {
      const ct = t + 0.18 + i * 0.065;
      burst(master, ct, 2500 + (i % 2) * 320, 0.085, 0.022, 'bandpass');
      note(ct, 740 + i * 18, 420, 0.032, 0.025, 'triangle', 0.002);
    }
  }

  function playSpaceRumble() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    // Subtle distant celestial sub-bass resonance when a meteor hits outside the hall window.
    note(t, 56, 34, 0.095, 1.35, 'sine', 0.22);
    burst(master, t + 0.05, 180, 0.06, 0.95, 'lowpass');
  }

  function playBagPunch() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    // Heavy leather thud + subtle chain rattle.
    note(t, 128, 38, 0.26, 0.19, 'sine', 0.003);
    burst(master, t, 460, 0.24, 0.11, 'lowpass');
    burst(master, t + 0.06, 3400, 0.065, 0.09, 'highpass');
    burst(master, t + 0.13, 2900, 0.045, 0.08, 'highpass');
  }

  function playChessClack(captured = false, checkmate = false) {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    const pitch = captured ? 320 : 410;
    note(t, pitch, 145, captured ? 0.09 : 0.065, 0.055, 'triangle', 0.002);
    burst(master, t, captured ? 1450 : 1850, captured ? 0.11 : 0.075, 0.032, 'bandpass');
    if (captured) {
      burst(master, t + 0.07, 1100, 0.06, 0.03, 'bandpass');
    }
    if (checkmate) {
      // Restrained brass boxing bell chime on checkmate.
      note(t + 0.09, 1046.5, 1040, 0.075, 0.75, 'sine', 0.003);
      note(t + 0.09, 2093, 2080, 0.028, 0.42, 'sine', 0.003);
    }
  }

  function playLeverPull() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    burst(master, t, 1450, 0.12, 0.06, 'bandpass');
    note(t, 260, 110, 0.11, 0.14, 'triangle', 0.004);
    note(t + 0.09, 440, 620, 0.055, 0.14, 'sine', 0.01);
  }

  function playArcadeSwitch(feesOn = false) {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    burst(master, t, 2600, 0.12, 0.032, 'bandpass');
    note(t, feesOn ? 360 : 520, feesOn ? 210 : 780, 0.085, 0.14, 'triangle', 0.003);
    if (feesOn) {
      // Tiny brass coin clinks.
      note(t + 0.08, 2240, 2180, 0.04, 0.12, 'sine', 0.002);
      note(t + 0.17, 2560, 2490, 0.032, 0.11, 'sine', 0.002);
    }
  }

  function playLightSwitch() {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    burst(master, t, 2900, 0.11, 0.026, 'bandpass');
    note(t + 0.01, 680, 920, 0.045, 0.07, 'sine', 0.003);
  }

  function playScanResult(status = 'pass') {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    if (status === 'fail') {
      note(t, 280, 175, 0.09, 0.16, 'sawtooth', 0.004);
      burst(master, t, 900, 0.07, 0.06, 'bandpass');
    } else if (status === 'timeout') {
      note(t, 440, 390, 0.075, 0.11, 'triangle', 0.003);
      note(t + 0.12, 390, 330, 0.075, 0.14, 'triangle', 0.003);
    } else {
      note(t, 587.3, 587.3, 0.075, 0.12, 'sine', 0.003);
      note(t + 0.085, 880, 880, 0.085, 0.22, 'sine', 0.004);
    }
  }

  function playPuzzleResult(correct = true) {
    if (muted || context?.state !== 'running') return;
    const t = context.currentTime;
    if (correct) {
      note(t, 523.25, 523.25, 0.09, 0.18, 'sine', 0.004);
      note(t + 0.09, 659.25, 659.25, 0.09, 0.22, 'sine', 0.004);
      note(t + 0.18, 783.99, 783.99, 0.1, 0.45, 'sine', 0.004);
    } else {
      note(t, 240, 185, 0.085, 0.18, 'triangle', 0.004);
    }
  }

  // Subtle proximity-gated ambient exhibit sounds (keeps hearth dominant in Main Hall).
  let ambTick = 0;
  function updateExhibitAmbience(dt, info = {}) {
    if (muted || context?.state !== 'running') return;
    ambTick += dt;
    if (ambTick < 0.34) return;
    ambTick = 0;
    const { room, comicDist = 99, trainDist = 99, rackDist = 99, flyDist = 99 } = info;
    const t = context.currentTime;
    if (room === 'fun') {
      if (comicDist < 4.2 && Math.random() < 0.72) {
        const lvl = (1 - comicDist / 4.2) * 0.032;
        burst(master, t, 3100 + Math.random() * 1400, lvl, 0.055 + Math.random() * 0.05, 'bandpass');
      } else if (flyDist < 3.6) {
        const lvl = (1 - flyDist / 3.6) * 0.024;
        note(t, 195 + Math.random() * 28, 215 + Math.random() * 22, lvl, 0.16, 'sine', 0.03);
      }
    } else if (room === 'main') {
      if (trainDist < 4.8) {
        const lvl = (1 - trainDist / 4.8) * 0.036;
        burst(master, t, 980, lvl, 0.032, 'bandpass');
        burst(master, t + 0.11, 860, lvl * 0.85, 0.032, 'bandpass');
      } else if (rackDist < 4.6) {
        const lvl = (1 - rackDist / 4.6) * 0.026;
        burst(master, t, 260, lvl, 0.3, 'lowpass');
      }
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
    playRotaryDial,
    playSpaceRumble,
    playBagPunch,
    playChessClack,
    playLeverPull,
    playArcadeSwitch,
    playLightSwitch,
    playScanResult,
    playPuzzleResult,
    updateExhibitAmbience,
  };
}
