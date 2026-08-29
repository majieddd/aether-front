/* Cosmic Conquest — Aether Front
   audio.js — Web Audio synthesis engine.
   No samples, no files. Every sound is layered synthesis.
   - Faction-tinged: each faction has a base note (human=LIGHT band, xeno=violet band, etc.)
   - "AAA-ish": 3+ voices per shot (carrier + sweep + noise + sub-bass)
*/
(() => {
'use strict';

const A = (window.AudioA = {
  ctx: null,
  master: null,
  masterGain: null,
  music: null,
  ready: false,
  muted: false,

  // Audio bus: send to convolver for ambient
  convolver: null,
  reverbSend: null,

  // persistent nodes
  noiseBuf: null,
  padGain: null,
  pad: null,

  // cached EQ per faction (fundamental for impact / voice)
  factionFreq: {
    human: 440, light: 528, xeno: 220, pirate: 174, parallel: 392
  },

  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    this.ctx = new C();
    this.master = this.ctx.createGain();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.7;

    // EQ-ish bandpass + soft compression (3-band simple)
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 14000; lp.Q.value = 0.3;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 60; hp.Q.value = 0.3;

    // gentle compressor
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4;
    comp.attack.value = 0.005; comp.release.value = 0.18;

    this.master.connect(lp);
    lp.connect(hp);
    hp.connect(comp);
    comp.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // make a noise buffer (1.5s) for noise-based sounds
    const len = Math.floor(this.ctx.sampleRate * 1.5);
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    let lastOut = 0; // pink-ish
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      d[i] = lastOut * 3.5;
    }

    // convolver for ambient tail
    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = this._makeImpulse(2.2, 2.0);
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.25;
    this.convolver.connect(this.reverbSend);
    this.reverbSend.connect(this.master);

    this._startPad();
    this.ready = true;
  },

  _makeImpulse(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
      }
    }
    return buf;
  },

  _now() { return this.ctx.currentTime; },
  _to(x) { return Math.max(0.001, x); },

  _envGain(t0, atk, dec, sus, rel, peak) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.linearRampToValueAtTime(sus, t0 + atk + dec);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + atk + dec + rel);
    return g;
  },

  _osc(type, freq, detune = 0) {
    const o = this.ctx.createOscillator();
    o.type = type; o.frequency.value = freq; o.detune.value = detune;
    return o;
  },

  // ── Ambient nebula pad ───────────────────────────
  _startPad() {
    if (!this.ctx) return;
    const t0 = this._now();
    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.0;
    this.padGain.gain.linearRampToValueAtTime(0.08, t0 + 4);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 0.6;
    this.padGain.connect(lp);
    lp.connect(this.convolver); // pad goes to reverb mostly

    // 3 detuned saws at low octave — A1, C2, E2
    const freqs = [55, 65.4, 82.4];
    const detunes = [-7, 0, 6];
    freqs.forEach((f, i) => {
      const o = this._osc('sawtooth', f, detunes[i]);
      const og = this.ctx.createGain();
      og.gain.value = 0.4;
      o.connect(og); og.connect(this.padGain);
      o.start(t0);
    });

    // slow LFO on filter
    const lfo = this._osc('sine', 0.07);
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 200;
    lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start(t0);

    this.pad = this.padGain;
  },

  setIntensity(level) {  // 0..1 — drives pad brightness + tempo
    if (!this.padGain) return;
    const t = this._now();
    this.padGain.gain.cancelScheduledValues(t);
    this.padGain.gain.setValueAtTime(this.padGain.gain.value, t);
    this.padGain.gain.linearRampToValueAtTime(0.04 + 0.12 * level, t + 0.4);
  },

  // ── Shoot (BOLT-style) ───────────────────────────
  shot(tower = 'bolt', faction = 'human') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = this.factionFreq[faction] || 440;
    const g = this._envGain(t0, 0.001, 0.04, 0.2, 0.12, 0.7);

    // voice 1: sweep osc
    const o1 = this._osc('square', base * 4, 0);
    o1.frequency.setValueAtTime(base * 6, t0);
    o1.frequency.exponentialRampToValueAtTime(base * 1.5, t0 + 0.08);
    o1.connect(g);

    // voice 2: sub thump
    const o2 = this._osc('sine', base * 0.5, 0);
    o2.frequency.setValueAtTime(base * 0.8, t0);
    o2.frequency.exponentialRampToValueAtTime(base * 0.3, t0 + 0.1);
    const g2 = this._envGain(t0, 0.001, 0.06, 0.0, 0.05, 0.5);
    o2.connect(g2);

    // voice 3: bandpassed noise crack
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.noiseBuf;
    noiseSrc.loop = false;
    noiseSrc.playbackRate.value = 0.8 + Math.random() * 0.4;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = base * 3; bp.Q.value = 4;
    const g3 = this._envGain(t0, 0.0005, 0.02, 0.0, 0.06, 0.45);
    noiseSrc.connect(bp); bp.connect(g3);

    g.connect(this.master); g2.connect(this.master); g3.connect(this.master);
    o1.start(t0); o2.start(t0); noiseSrc.start(t0);
    o1.stop(t0 + 0.2); o2.stop(t0 + 0.2); noiseSrc.stop(t0 + 0.15);
  },

  // ── Heavy shot (e.g. mortar) ─────────────────────
  heavyShot(faction = 'human') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = (this.factionFreq[faction] || 220) * 0.5;
    const g = this._envGain(t0, 0.002, 0.08, 0.3, 0.5, 0.85);
    const o = this._osc('sawtooth', base);
    o.frequency.setValueAtTime(base * 2, t0);
    o.frequency.exponentialRampToValueAtTime(base * 0.25, t0 + 0.4);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.6);

    // boom noise
    const ns = ctx.createBufferSource(); ns.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 240;
    const g2 = this._envGain(t0, 0.002, 0.1, 0.1, 0.4, 0.7);
    ns.connect(bp); bp.connect(g2); g2.connect(this.master);
    ns.start(t0); ns.stop(t0 + 0.6);

    // low rumble
    const rumble = this._osc('sine', 35);
    const gr = this._envGain(t0, 0.005, 0.15, 0.4, 0.6, 0.6);
    rumble.connect(gr); gr.connect(this.master);
    rumble.start(t0); rumble.stop(t0 + 0.8);
  },

  // ── Beam / laser tower ───────────────────────────
  beam(faction = 'light') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = (this.factionFreq[faction] || 528) * 1.5;
    const g = this._envGain(t0, 0.01, 0.02, 0.6, 0.18, 0.5);
    const o = this._osc('sawtooth', base, 0);
    o.frequency.setValueAtTime(base * 1.5, t0);
    o.frequency.exponentialRampToValueAtTime(base, t0 + 0.15);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = base * 1.2; bp.Q.value = 8;
    o.connect(bp); bp.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.3);

    // hum
    const o2 = this._osc('sine', base * 0.5);
    const g2 = this._envGain(t0, 0.02, 0.05, 0.4, 0.15, 0.4);
    o2.connect(g2); g2.connect(this.master);
    o2.start(t0); o2.stop(t0 + 0.3);
  },

  // ── Explosion (large) ───────────────────────────
  explosion(faction = 'pirate') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = (this.factionFreq[faction] || 220) * 0.4;
    // sub thump
    const o = this._osc('sine', base * 0.5);
    o.frequency.setValueAtTime(120, t0);
    o.frequency.exponentialRampToValueAtTime(20, t0 + 0.6);
    const g = this._envGain(t0, 0.002, 0.2, 0.3, 0.7, 0.95);
    o.connect(g); g.connect(this.master); g.connect(this.convolver);
    o.start(t0); o.stop(t0 + 1.0);

    // mid crack
    const ns = ctx.createBufferSource(); ns.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = base * 2.5; bp.Q.value = 2;
    const g2 = this._envGain(t0, 0.001, 0.05, 0.4, 0.45, 0.85);
    ns.connect(bp); bp.connect(g2); g2.connect(this.master); g2.connect(this.convolver);
    ns.start(t0); ns.stop(t0 + 0.7);
  },

  // ── Hit impact (small) ───────────────────────────
  hit(faction = 'human') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = this.factionFreq[faction] || 440;
    const ns = ctx.createBufferSource(); ns.buffer = this.noiseBuf;
    ns.playbackRate.value = 0.9;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = base * 1.5; bp.Q.value = 3;
    const g = this._envGain(t0, 0.001, 0.02, 0.0, 0.06, 0.35);
    ns.connect(bp); bp.connect(g); g.connect(this.master);
    ns.start(t0); ns.stop(t0 + 0.1);
  },

  // ── Unit death (faction choir + sub) ─────────────
  death(faction = 'human') {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const base = (this.factionFreq[faction] || 220) * 0.5;
    // descending saw
    const o = this._osc('sawtooth', base);
    o.frequency.setValueAtTime(base * 2, t0);
    o.frequency.exponentialRampToValueAtTime(base * 0.25, t0 + 0.5);
    const g = this._envGain(t0, 0.002, 0.1, 0.2, 0.4, 0.65);
    o.connect(g); g.connect(this.master); g.connect(this.convolver);
    o.start(t0); o.stop(t0 + 0.6);
    // choir — 3 detuned sines descending together
    [0, 7, -5].forEach(det => {
      const o2 = this._osc('sine', base, det);
      o2.frequency.setValueAtTime(base * 1.5, t0);
      o2.frequency.exponentialRampToValueAtTime(base * 0.5, t0 + 0.45);
      const g2 = this._envGain(t0, 0.01, 0.1, 0.3, 0.4, 0.35);
      o2.connect(g2); g2.connect(this.convolver);
      o2.start(t0); o2.stop(t0 + 0.6);
    });
  },

  // ── Place tower (industrial thunk) ───────────────
  place() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const o = this._osc('square', 120);
    o.frequency.setValueAtTime(180, t0);
    o.frequency.exponentialRampToValueAtTime(45, t0 + 0.18);
    const g = this._envGain(t0, 0.001, 0.04, 0.1, 0.2, 0.7);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.3);

    // metallic settle — short noise
    const ns = ctx.createBufferSource(); ns.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter(); bp.type = 'highpass'; bp.frequency.value = 3000;
    const g2 = this._envGain(t0, 0.001, 0.02, 0.0, 0.1, 0.4);
    ns.connect(bp); bp.connect(g2); g2.connect(this.master);
    ns.start(t0); ns.stop(t0 + 0.2);
  },

  // ── Wave start — brass swell ─────────────────────
  waveStart() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    // three-note major chord swelling
    [220, 277, 330].forEach((f, i) => {
      const o = this._osc('sawtooth', f, (i - 1) * 3);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.4);
      g.gain.linearRampToValueAtTime(0.0, t0 + 1.6);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200;
      o.connect(lp); lp.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + 1.7);
    });
    // war drum
    [0, 0.4, 0.8].forEach(t => {
      const o = this._osc('sine', 50);
      const g = this._envGain(t0 + t, 0.002, 0.05, 0.2, 0.2, 0.7);
      o.connect(g); g.connect(this.master);
      o.start(t0 + t); o.stop(t0 + t + 0.4);
    });
  },

  // ── UI click ─────────────────────────────────────
  click() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const o = this._osc('sine', 1500, 0);
    const g = this._envGain(t0, 0.001, 0.03, 0, 0.05, 0.18);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.1);
  },

  hover() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const o = this._osc('sine', 2200, 0);
    const g = this._envGain(t0, 0.001, 0.02, 0, 0.03, 0.06);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + 0.06);
  },

  // ── Win (ascending arpeggio) ─────────────────────
  win() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const seq = [261.6, 329.6, 392, 523.3, 659.2, 783.9];
    seq.forEach((f, i) => {
      const ot = t0 + i * 0.08;
      const o = this._osc('triangle', f, 0);
      const g = this._envGain(ot, 0.005, 0.1, 0.2, 0.3, 0.4);
      o.connect(g); g.connect(this.master); g.connect(this.convolver);
      o.start(ot); o.stop(ot + 0.5);
    });
    // final chord
    [261.6, 329.6, 392, 523.3].forEach(f => {
      const o = this._osc('sine', f);
      const g = this._envGain(t0 + seq.length * 0.08, 0.02, 0.2, 0.4, 1.0, 0.45);
      o.connect(g); g.connect(this.master); g.connect(this.convolver);
      o.start(t0 + seq.length * 0.08); o.stop(t0 + seq.length * 0.08 + 1.5);
    });
  },

  // ── Lose (descending tritone cluster) ────────────
  lose() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    [220, 233, 277].forEach((f, i) => {
      const o = this._osc('sawtooth', f, 0);
      const g = this._envGain(t0, 0.02, 0.3, 0.3, 1.5, 0.4);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
      o.connect(lp); lp.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + 2.0);
    });
  },

  // ── Special / ability cast ───────────────────────
  ability() {
    if (!this.ready || this.muted) return;
    const ctx = this.ctx; const t0 = this._now();
    const o = this._osc('sine', 200, 0);
    o.frequency.exponentialRampToValueAtTime(1600, t0 + 0.4);
    const g = this._envGain(t0, 0.02, 0.1, 0.3, 0.4, 0.55);
    o.connect(g); g.connect(this.master); g.connect(this.convolver);
    o.start(t0); o.stop(t0 + 0.6);
    // shimmer
    [1, 1.5, 2].forEach((mult, i) => {
      const o2 = this._osc('sine', 400 * mult, 0);
      const g2 = this._envGain(t0 + 0.1, 0.05, 0.1, 0.2, 0.3, 0.3);
      o2.connect(g2); g2.connect(this.convolver);
      o2.start(t0 + 0.1); o2.stop(t0 + 0.6);
    });
  },

  setMute(m) {
    this.muted = m;
    if (this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this._now());
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, this._now());
      this.masterGain.gain.linearRampToValueAtTime(m ? 0 : 0.7, this._now() + 0.05);
    }
  },

  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
});

})();
