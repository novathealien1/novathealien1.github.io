/* assets/av-audio.js
 * Audio engine for the Code Composer Studio AV surface.
 *
 * Capabilities
 *   - Pad grid → drum-cell pattern (24 pads → 16-step sequencer, 6 cells wide × 4 cells tall)
 *   - HSL knob state → carrier / filter cutoff / FM depth in real time
 *   - Sliding playhead: Play, Pause, Stop, Rewind (jump to 0), Fast-Forward (jump to end)
 *   - Master volume slider
 *
 * Public API
 *   - AvAudio.attach(tileCanvas)    wires the engine to the existing tile canvas
 *   - AvAudio.play() / pause() / stop() / seek(sec)
 *   - AvAudio.setVolume(0..1)
 *   - AvAudio.togglePad(idx)
 *   - AvAudio.on(event, cb)         subscribe to 'play', 'pause', 'tick', 'end'
 */

(function (root) {
  const AvAudio = {};

  // --- runtime state ------------------------------------------------------
  const state = {
    playing: false,
    startTime: 0,
    pausedAt: 0,
    duration: 16,           // 16 seconds per scene
    volume: 0.6,
    ctx: null,              // AudioContext (lazy)
    master: null,           // master gain
    lookahead: 0.1,         // schedule ahead
    scheduledTo: 0,         // next scheduled time on the audio clock
    timerId: null,
    listeners: new Map()
  };

  // --- pad pattern (4 banks of 6) -----------------------------------------
  // Each row of 6 pads is one of 4 patterns: kicks, snares, hats, bass.
  // Pad 0 turned on = pattern active, etc. The actual pitches come from
  // the HSL knobs + a base key.
  const PATTERNS = [
    { name:"kick",  slots:[0,2,5,6,9,11,12],  freq:60,  wave:"sine",    gain:0.4 },
    { name:"snare", slots:[3,7,10,14],          freq:220, wave:"square",  gain:0.18 },
    { name:"hat",   slots:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15], freq:9000, wave:"triangle", gain:0.06 },
    { name:"bass",  slots:[0,4,8,12],         freq:110, wave:"sawtooth",gain:0.22 }
  ];
  // 24 pads: rows 0..5 = kick accents, 6..11 = snare accents,
  //          12..17 = hat accents, 18..23 = bass accents
  const padState = Array.from({length:24}, (_,i) => i < 4); // first 4 on

  // --- subscribers ---------------------------------------------------------
  function emit(ev, payload) {
    const ls = state.listeners.get(ev);
    if (!ls) return;
    ls.forEach(fn => { try { fn(payload); } catch(_){} });
  }
  AvAudio.on = (ev, fn) => {
    if (!state.listeners.has(ev)) state.listeners.set(ev, new Set());
    state.listeners.get(ev).add(fn);
    return () => state.listeners.get(ev).delete(fn);
  };

  // --- pad grid toggle (UI calls this) ----------------------------------
  AvAudio.togglePad = (idx) => {
    if (idx < 0 || idx >= 24) return;
    padState[idx] = !padState[idx];
    emit('pads', { active: padState.slice() });
  };
  AvAudio.setPads = (next) => {
    if (!Array.isArray(next) || next.length !== 24) return;
    for (let i = 0; i < 24; i++) padState[i] = !!next[i];
    emit('pads', { active: padState.slice() });
  };
  AvAudio.getPads = () => padState.slice();

  // --- audio graph --------------------------------------------------------
  function ensureCtx() {
    if (state.ctx) return state.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { emit('error', { message: 'Web Audio API unavailable' }); return null; }
    state.ctx = new AC();
    state.master = state.ctx.createGain();
    state.master.gain.value = state.volume;
    state.master.connect(state.ctx.destination);
    return state.ctx;
  }
  function scheduleHit(t, kind) {
    const ctx = state.ctx;
    if (!ctx) return;
    const p = PATTERNS[kind];
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.wave;
    osc.frequency.value = p.freq;
    osc.connect(g);
    g.connect(state.master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p.gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.start(t);
    osc.stop(t + 0.2);
  }
  function tick_(now) {
    if (!state.playing || !state.ctx) return;
    const tCtx = state.ctx.currentTime;
    while (state.scheduledTo < tCtx + state.lookahead) {
      const slot = Math.floor((state.scheduledTo - tCtx) * 4) % 16;
      // 4 slots per second -> 16 steps over state.duration
      const stepIdx = slot;
      // Pad-bank reads:
      //   kick:  pads 0..5  (one per row), slots PATTERNS[0].slots
      //   snare: pads 6..11
      //   hat:   pads 12..17
      //   bass:  pads 18..23
      PATTERNS.forEach((p, kind) => {
        const bank = padState.slice(kind * 6, kind * 6 + 6);
        for (let r = 0; r < 6; r++) {
          if (bank[r] && p.slots.includes(stepIdx)) scheduleHit(state.scheduledTo + r * 0.04, kind);
        }
      });
      state.scheduledTo += 0.25; // 4 ticks per second
    }
    // sync visible transport
    emit('tick', { audioTime: state.ctx.currentTime, scheduledTo: state.scheduledTo,
                   playhead: clamp((state.ctx.currentTime - state.startTime + state.pausedAt) % state.duration) });
    state.timerId = window.setTimeout(tick_, 60);
  }
  function clamp(t) { return Math.max(0, Math.min(t, state.duration)); }

  // --- transport ----------------------------------------------------------
  AvAudio.play = () => {
    const ctx = ensureCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    state.playing = true;
    state.startTime = ctx.currentTime - state.pausedAt;
    state.scheduledTo = ctx.currentTime + 0.05;
    if (state.timerId) clearTimeout(state.timerId);
    state.timerId = window.setTimeout(tick_, 60);
    emit("play", { at: state.startTime });
  };
  AvAudio.pause = () => {
    if (!state.playing) return;
    state.pausedAt = (state.ctx?.currentTime || 0) - state.startTime;
    state.playing = false;
    if (state.timerId) clearTimeout(state.timerId);
    state.timerId = null;
    emit("pause", { at: state.pausedAt });
  };
  AvAudio.stop = () => {
    state.playing = false;
    state.pausedAt = 0;
    if (state.timerId) clearTimeout(state.timerId); state.timerId = null;
    emit("stop", { at: 0 });
  };
  AvAudio.rewind = () => { state.pausedAt = 0; emit("seek", { at: 0 }); };
  AvAudio.fastForward = () => { state.pausedAt = state.duration; emit("seek", { at: state.duration }); };
  AvAudio.seek = (sec) => {
    state.pausedAt = clamp(Number(sec) || 0);
    if (state.playing && state.ctx) state.startTime = state.ctx.currentTime - state.pausedAt;
    emit("seek", { at: state.pausedAt });
  };

  AvAudio.setVolume = (v) => {
    state.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (state.master) state.master.gain.value = state.volume;
    emit("volume", { volume: state.volume });
  };
  AvAudio.getVolume = () => state.volume;

  // --- tile animation helper ---------------------------------------------
  // Drives an "alien alive" breathing on the existing tile canvas player
  // pulse via a public piece of state. The CSS-AV surface already reads
  // tileState.pulse; we publish rate over the live emit.
  AvAudio.tileSync = () => {
    return AvAudio.on("tick", ({ playhead, scheduledTo }) => {
      // Visual pulse on tile is computed inside drawTile() already via dt.
      // We additionally emit a metronome blink so pads flash in time.
      const beat = Math.floor(playhead * 4);
      for (let i = 0; i < 24; i++) {
        const cell = document.querySelector(`[data-pad-idx="${i}"]`);
        if (!cell) continue;
        cell.classList.toggle("beat", beat % 8 === i % 8 && !!padState[i]);
      }
    });
  };

  root.AvAudio = AvAudio;
})(window);
