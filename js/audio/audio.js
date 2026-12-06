// 程式合成的音效與晶片音樂（WebAudio）
const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
const freqOf = (n) => {
  const m = /^([A-G][#b]?)(-?\d)$/.exec(n);
  if (!m) return 0;
  const midi = (+m[2] + 1) * 12 + NOTE[m[1]];
  return 440 * Math.pow(2, (midi - 69) / 12);
};
const midiFreq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const CHORD_Q = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], dim: [0, 3, 6], sus: [0, 5, 7], maj7: [0, 4, 7, 11] };
function chordNotes(name, oct = 3) {
  const m = /^([A-G][#b]?)(.*)$/.exec(name);
  const root = (oct + 1) * 12 + NOTE[m[1]];
  const q = CHORD_Q[m[2]] || CHORD_Q[''];
  return { root, notes: q.map((x) => root + x) };
}

// ---------------- 樂曲 ----------------
const LULLABY = [
  'G4 - - - E4 - G4 - A4 - - - G4 - - -',
  'E4 - - - C4 - D4 - E4 - - - - - - -',
  'F4 - - - A4 - C5 - B4 - A4 - G4 - - -',
  'D4 - - - E4 - F4 - G4 - - - - - - -',
  'G4 - - - E4 - G4 - C5 - - - B4 - A4 -',
  'A4 - - - E4 - A4 - G4 - - - - - - -',
  'F4 - - - E4 - D4 - E4 - C4 - D4 - - -',
  'C4 - - - - - - - - - - - . . . .',
];
const LULLABY_CH = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'];
const minorize = (bars) => bars.map((b) => b.replace(/E(\d)/g, 'Eb$1').replace(/A(\d)/g, 'Ab$1').replace(/B(\d)/g, 'Bb$1'));

export const TRACKS = {
  title: { bpm: 72, chords: LULLABY_CH, lead: LULLABY, lw: 0.25, arp: 'pad', bass: 'long', drums: 'none', oct: 0 },
  town: { bpm: 80, chords: LULLABY_CH, lead: LULLABY, lw: 'tri', arp: 'up', bass: 'pulse', drums: 'soft', oct: 12 },
  rest: { bpm: 70, chords: LULLABY_CH, lead: LULLABY, lw: 'tri', arp: 'updown', bass: 'long', drums: 'none', oct: 0, quiet: true },
  ending: { bpm: 76, chords: LULLABY_CH, lead: LULLABY, lw: 0.125, arp: 'updown', bass: 'octave', drums: 'soft', oct: 12 },
  final: { bpm: 150, chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Ab', 'Fm', 'Cm'], lead: minorize(LULLABY), lw: 0.25, arp: 'up', bass: 'octave', drums: 'rock', oct: 12 },
  map: {
    bpm: 100, chords: ['D', 'G', 'A', 'D', 'Bm', 'G', 'A', 'D'], lw: 0.5, arp: 'up', bass: 'pulse', drums: 'soft', oct: 0,
    lead: ['F#4 - A4 - D5 - - - C#5 - B4 - A4 - - -', 'B4 - - - G4 - B4 - D5 - - - B4 - - -', 'C#5 - - - A4 - C#5 - E5 - - - D5 - C#5 -', 'D5 - - - - - - - A4 - - - F#4 - - -',
      'F#4 - B4 - D5 - F#5 - E5 - D5 - B4 - - -', 'G4 - B4 - D5 - G5 - F#5 - E5 - D5 - - -', 'E5 - - - C#5 - A4 - B4 - C#5 - E5 - - -', 'D5 - - - - - - - - - - - . . . .'],
  },
  forest: {
    bpm: 132, chords: ['Am', 'F', 'G', 'Em', 'Am', 'F', 'G', 'E'], lw: 0.25, arp: 'up', bass: 'octave', drums: 'rock', oct: 0,
    lead: ['A4 - C5 - E5 - A5 - G5 - E5 - D5 - C5 -', 'F4 - A4 - C5 - F5 - E5 - C5 - A4 - - -', 'G4 - B4 - D5 - G5 - F5 - D5 - B4 - G4 -', 'E5 - - - D5 - - - B4 - - - G4 - - -',
      'A4 - - C5 E5 - - A5 G5 - E5 - D5 - E5 -', 'F5 - E5 - C5 - A4 - C5 - D5 - E5 - - -', 'D5 - - - B4 - G4 - B4 - D5 - G5 - F5 -', 'E5 - - - - - - - G#4 - - - B4 - - -'],
  },
  castle: {
    bpm: 126, chords: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Gm', 'A', 'Dm'], lw: 0.125, arp: 'updown', bass: 'root8', drums: 'march', oct: 0,
    lead: ['D5 - F5 - A5 - - - G5 - F5 - E5 - D5 -', 'D5 - - - F5 - - - Bb4 - - - D5 - - -', 'C5 - E5 - G5 - - - F5 - E5 - D5 - C5 -', 'C#5 - - - E5 - - - A4 - - - - - - -',
      'F5 - E5 - D5 - A4 - D5 - F5 - A5 - - -', 'G5 - F5 - D5 - Bb4 - D5 - G5 - Bb5 - - -', 'A5 - G5 - F5 - E5 - C#5 - E5 - A4 - - -', 'D5 - - - - - - - . . . . . . . .'],
  },
  stars: {
    bpm: 120, chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'B', 'Em'], lw: 0.5, arp: 'updown', bass: 'pulse', drums: 'soft', oct: 0,
    lead: ['B4 - - - E5 - - - G5 - - - F#5 - E5 -', 'E5 - - - - - - - C5 - - - D5 - E5 -', 'D5 - - - B4 - - - G4 - - - A4 - B4 -', 'A4 - - - - - - - F#4 - - - A4 - - -',
      'B4 - E5 - G5 - B5 - A5 - G5 - F#5 - E5 -', 'G5 - - - E5 - - - C5 - - - E5 - G5 -', 'F#5 - - - D#5 - - - B4 - - - D#5 - F#5 -', 'E5 - - - - - - - - - - - . . . .'],
  },
  boss: {
    bpm: 150, chords: ['Am', 'Am', 'F', 'E', 'Am', 'Bb', 'E', 'E'], lw: 0.25, arp: 'up', bass: 'octave', drums: 'rock', oct: 0,
    lead: ['A4 A4 . A4 C5 . A4 . E5 . D5 . C5 . B4 .', 'A4 A4 . A4 C5 . E5 . A5 . G5 . E5 . D5 .', 'F5 - - - E5 - - - D5 - - - C5 - D5 -', 'E5 - - - G#4 - - - B4 - - - E5 - - -',
      'A5 - G5 - E5 - C5 - A4 - C5 - E5 - G5 -', 'F5 - - - D5 - - - Bb4 - - - D5 - F5 -', 'E5 - D5 - C5 - B4 - G#4 - B4 - D5 - E5 -', 'E5 - - - - - - - B4 - - - G#4 - - -'],
  },
  shop: {
    bpm: 112, chords: ['F', 'Dm', 'Bb', 'C'], lw: 0.5, arp: 'up', bass: 'pulse', drums: 'soft', oct: 0,
    lead: ['C5 . A4 . C5 . F5 . E5 . C5 . A4 . . .', 'D5 . F5 . A5 . F5 . D5 . . . . . . .', 'D5 . Bb4 . D5 . F5 . E5 . D5 . C5 . . .', 'C5 . E5 . G5 . E5 . C5 - - - . . . .'],
  },
};

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.vol = { music: 0.5, sfx: 0.7 };
    this.track = null;
    this.wantTrack = null;
    this.waves = {};
  }
  // 音訊出錯（沒有音效裝置、瀏覽器阻擋等）時安靜地停用，不影響遊戲
  init() {
    if (this.failed) return;
    try { this._init(); } catch (e) { this.failed = true; this.ctx = null; console.warn('audio disabled', e); }
  }
  _init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createDynamicsCompressor();
    this.master.threshold.value = -10;
    this.master.connect(c.destination);
    this.musicGain = c.createGain();
    this.sfxGain = c.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.applyVol();
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.wantTrack) this.play(this.wantTrack, true);
  }
  setVolume(music, sfx) { this.vol.music = music; this.vol.sfx = sfx; this.applyVol(); }
  applyVol() {
    if (!this.ctx) return;
    this.musicGain.gain.value = this.vol.music * 0.55;
    this.sfxGain.gain.value = this.vol.sfx * 0.8;
  }
  pulse(duty) {
    if (duty === 'tri') return null;
    if (this.waves[duty]) return this.waves[duty];
    const n = 32;
    const re = new Float32Array(n);
    const im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    this.waves[duty] = this.ctx.createPeriodicWave(re, im);
    return this.waves[duty];
  }

  // ---------------- 基本發聲 ----------------
  osc(dest, { type = 'square', duty, freq, t = 0, dur = 0.1, vol = 0.2, slide, attack = 0.004, release = 0.04, vib = 0 }) {
    const c = this.ctx;
    const t0 = c.currentTime + t;
    const o = c.createOscillator();
    if (duty !== undefined && duty !== 'tri') o.setPeriodicWave(this.pulse(duty));
    else o.type = duty === 'tri' ? 'triangle' : type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur);
    if (vib) {
      const lfo = c.createOscillator(); const lg = c.createGain();
      lfo.frequency.value = 6; lg.gain.value = vib;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0); lfo.stop(t0 + dur + release);
    }
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.setValueAtTime(vol, t0 + Math.max(attack, dur - release));
    g.gain.linearRampToValueAtTime(0, t0 + dur + release);
    o.connect(g); g.connect(dest);
    o.start(t0); o.stop(t0 + dur + release + 0.02);
  }
  noise(dest, { t = 0, dur = 0.1, vol = 0.2, filter = 'lowpass', freq = 2000, q = 1, slide, attack = 0.002 }) {
    const c = this.ctx;
    const t0 = c.currentTime + t;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = filter; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
    if (slide) f.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }

  // ---------------- 音效 ----------------
  sfx(name, opt = {}) {
    if (!this.ctx || this.vol.sfx <= 0 || this.ctx.state !== 'running') return;
    try { this._sfx(name, opt); } catch (e) { /* 忽略 */ }
  }
  _sfx(name, opt = {}) {
    const D = this.sfxGain;
    const T = (f) => this.osc(D, f);
    const N = (f) => this.noise(D, f);
    const p = opt.pitch || 1;
    switch (name) {
      case 'click': T({ duty: 0.5, freq: 880, dur: 0.03, vol: 0.12 }); break;
      case 'hover': T({ duty: 0.25, freq: 1400, dur: 0.012, vol: 0.05 }); break;
      case 'card': N({ dur: 0.12, vol: 0.18, filter: 'bandpass', freq: 900, slide: 3200, q: 1.5 }); break;
      case 'draw': N({ dur: 0.05, vol: 0.08, filter: 'highpass', freq: 3000 }); break;
      case 'shuffle': for (let i = 0; i < 6; i++) N({ t: i * 0.035, dur: 0.04, vol: 0.08, filter: 'highpass', freq: 2500 + i * 200 }); break;
      case 'hit':
        N({ dur: 0.12, vol: 0.32, filter: 'lowpass', freq: 2400 * p, slide: 300 });
        T({ type: 'square', freq: 160 * p, slide: 50, dur: 0.08, vol: 0.16 });
        break;
      case 'hitHeavy':
        N({ dur: 0.28, vol: 0.4, filter: 'lowpass', freq: 1800, slide: 120 });
        T({ type: 'sine', freq: 110, slide: 34, dur: 0.26, vol: 0.4 });
        T({ type: 'square', freq: 220, slide: 60, dur: 0.1, vol: 0.12 });
        break;
      case 'slash': N({ dur: 0.1, vol: 0.22, filter: 'bandpass', freq: 4000, slide: 900, q: 2 }); break;
      case 'hurt':
        T({ type: 'square', freq: 220, slide: 70, dur: 0.16, vol: 0.18 });
        N({ dur: 0.16, vol: 0.25, filter: 'lowpass', freq: 900 });
        break;
      case 'block':
        T({ duty: 0.5, freq: 520, dur: 0.05, vol: 0.12 });
        T({ type: 'triangle', freq: 1040, dur: 0.12, vol: 0.12, t: 0.01 });
        break;
      case 'clang':
        T({ duty: 0.25, freq: 1320, dur: 0.06, vol: 0.12 }); T({ type: 'triangle', freq: 1980, dur: 0.22, vol: 0.12 });
        N({ dur: 0.06, vol: 0.1, filter: 'highpass', freq: 5000 });
        break;
      case 'break':
        for (let i = 0; i < 5; i++) N({ t: i * 0.03, dur: 0.12, vol: 0.25, filter: 'highpass', freq: 3000 + Math.random() * 3000, q: 3 });
        T({ type: 'sine', freq: 300, slide: 40, dur: 0.45, vol: 0.45 });
        T({ duty: 0.125, freq: 1760, slide: 440, dur: 0.3, vol: 0.08 });
        break;
      case 'fire': N({ dur: 0.35, vol: 0.3, filter: 'lowpass', freq: 400, slide: 2600 }); for (let i = 0; i < 5; i++) N({ t: 0.05 + i * 0.05, dur: 0.03, vol: 0.1, filter: 'highpass', freq: 3000 }); break;
      case 'ice': [2093, 2637, 3136].forEach((f, i) => T({ type: 'triangle', freq: f, dur: 0.12, vol: 0.1, t: i * 0.04 })); N({ dur: 0.15, vol: 0.1, filter: 'highpass', freq: 6000 }); break;
      case 'bolt': N({ dur: 0.22, vol: 0.28, filter: 'bandpass', freq: 2200, q: 0.8 }); T({ duty: 0.5, freq: 70, dur: 0.2, vol: 0.18, vib: 40 }); break;
      case 'melt': this.sfx('fire'); T({ type: 'sine', freq: 180, slide: 40, dur: 0.4, vol: 0.4 }); N({ t: 0.05, dur: 0.4, vol: 0.3, filter: 'lowpass', freq: 1200, slide: 100 }); break;
      case 'super': this.sfx('ice'); this.sfx('bolt'); T({ duty: 0.125, freq: 2400, slide: 600, dur: 0.25, vol: 0.1 }); break;
      case 'overload': N({ dur: 0.5, vol: 0.45, filter: 'lowpass', freq: 2400, slide: 80 }); T({ type: 'sine', freq: 90, slide: 30, dur: 0.5, vol: 0.5 }); this.sfx('bolt'); break;
      case 'heal': [523, 659, 784, 1047].forEach((f, i) => T({ duty: 0.5, freq: f, dur: 0.08, vol: 0.08, t: i * 0.06 })); break;
      case 'buff': T({ duty: 0.25, freq: 330, slide: 880, dur: 0.18, vol: 0.12 }); break;
      case 'debuff': T({ type: 'sawtooth', freq: 440, slide: 140, dur: 0.22, vol: 0.09 }); break;
      case 'gold': T({ duty: 0.5, freq: 988, dur: 0.06, vol: 0.1 }); T({ duty: 0.5, freq: 1319, dur: 0.18, vol: 0.1, t: 0.06 }); break;
      case 'potion': for (let i = 0; i < 4; i++) T({ type: 'sine', freq: 300 + i * 120, slide: 600 + i * 160, dur: 0.06, vol: 0.12, t: i * 0.06 }); break;
      case 'energy': T({ duty: 0.25, freq: 660, slide: 1320, dur: 0.1, vol: 0.1 }); break;
      case 'death': N({ dur: 0.5, vol: 0.25, filter: 'lowpass', freq: 3000, slide: 100 }); T({ duty: 0.5, freq: 400, slide: 60, dur: 0.45, vol: 0.12 }); break;
      case 'summon': N({ dur: 0.4, vol: 0.18, filter: 'bandpass', freq: 200, slide: 1200, q: 2 }); break;
      case 'charge': T({ duty: 0.25, freq: 110, slide: 880, dur: 0.6, vol: 0.12, vib: 10 }); break;
      case 'turn': T({ duty: 0.5, freq: 784, dur: 0.07, vol: 0.08 }); T({ duty: 0.5, freq: 1175, dur: 0.12, vol: 0.08, t: 0.07 }); break;
      case 'enemyTurn': T({ duty: 0.5, freq: 392, dur: 0.07, vol: 0.08 }); T({ duty: 0.5, freq: 294, dur: 0.12, vol: 0.08, t: 0.07 }); break;
      case 'error': T({ duty: 0.5, freq: 110, dur: 0.1, vol: 0.12 }); break;
      case 'page': [784, 988, 1175, 1568, 1976].forEach((f, i) => T({ type: 'triangle', freq: f, dur: 0.2, vol: 0.1, t: i * 0.07 })); break;
      case 'win': ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => T({ duty: 0.25, freq: freqOf(n), dur: i === 3 ? 0.5 : 0.12, vol: 0.12, t: i * 0.12 })); break;
      case 'lose': ['A4', 'F4', 'D4', 'A3'].forEach((n, i) => T({ duty: 0.5, freq: freqOf(n), dur: i === 3 ? 0.8 : 0.22, vol: 0.12, t: i * 0.25 })); break;
      case 'levelup': ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, i) => T({ duty: 0.125, freq: freqOf(n), dur: 0.1, vol: 0.1, t: i * 0.07 })); break;
      case 'unlock': ['G5', 'C6', 'E6', 'G6'].forEach((n, i) => T({ type: 'triangle', freq: freqOf(n), dur: 0.25, vol: 0.14, t: i * 0.1 })); break;
      case 'dodge': N({ dur: 0.15, vol: 0.15, filter: 'bandpass', freq: 2000, slide: 400, q: 2 }); break;
      case 'knife': N({ dur: 0.06, vol: 0.18, filter: 'bandpass', freq: 5000, q: 3 }); T({ duty: 0.125, freq: 2000, slide: 1200, dur: 0.05, vol: 0.06 }); break;
      case 'step': N({ dur: 0.05, vol: 0.06, filter: 'lowpass', freq: 600 }); break;
      case 'type': T({ duty: 0.5, freq: 600 + Math.random() * 80, dur: 0.015, vol: 0.035 }); break;
      case 'chest': T({ type: 'triangle', freq: 220, slide: 440, dur: 0.2, vol: 0.18 }); setTimeout(() => this.sfx('page'), 150); break;
      default: break;
    }
  }

  // ---------------- 音樂 ----------------
  play(name, force = false) {
    try { this._play(name, force); } catch (e) { console.warn(e); }
  }
  _play(name, force = false) {
    this.wantTrack = name;
    if (!this.ctx) return;
    if (!force && this.track && this.track.name === name) return;
    this.stopMusic();
    const def = TRACKS[name];
    if (!def) return;
    this.track = { name, def, step: 0, next: this.ctx.currentTime + 0.12, bars: this.compile(def) };
    this.timer = setInterval(() => { try { this.schedule(); } catch (e) { this.stopMusic(); } }, 30);
  }
  stopMusic() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.track && this.track.bus) {
      const g = this.track.bus;
      const t = this.ctx.currentTime;
      g.gain.setValueAtTime(g.gain.value, t);
      g.gain.linearRampToValueAtTime(0, t + 0.4);
      setTimeout(() => g.disconnect(), 600);
    }
    this.track = null;
  }
  compile(def) {
    // 把旋律轉成事件：每小節 16 步
    const lead = [];
    const tokens = def.lead.join(' ').split(/\s+/).filter(Boolean);
    let cur = null;
    tokens.forEach((tk, i) => {
      if (tk === '-') { if (cur) cur.len++; return; }
      cur = null;
      if (tk === '.') return;
      cur = { step: i, len: 1, f: freqOf(tk) * Math.pow(2, (def.oct || 0) / 12) };
      lead.push(cur);
    });
    return { lead, total: tokens.length };
  }
  schedule() {
    const tr = this.track;
    if (!tr || !this.ctx) return;
    const c = this.ctx;
    if (!tr.bus) { tr.bus = c.createGain(); tr.bus.gain.value = tr.def.quiet ? 0.7 : 1; tr.bus.connect(this.musicGain); }
    const spb = 60 / tr.def.bpm / 4;
    while (tr.next < c.currentTime + 0.15) {
      this.playStep(tr, tr.step, tr.next - c.currentTime, spb);
      tr.step = (tr.step + 1) % tr.bars.total;
      tr.next += spb;
    }
  }
  playStep(tr, step, t, spb) {
    const def = tr.def;
    const bus = tr.bus;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const ch = chordNotes(def.chords[bar % def.chords.length], 3);
    // 旋律
    for (const n of tr.bars.lead) if (n.step === step) this.osc(bus, { duty: def.lw, freq: n.f, t, dur: n.len * spb * 0.92, vol: def.lw === 'tri' ? 0.2 : 0.085, attack: 0.006, release: 0.05, vib: n.len >= 4 ? 3 : 0 });
    // 和弦琶音
    const notes = [...ch.notes, ch.notes[0] + 12];
    if (def.arp === 'up' && s % 2 === 0) this.osc(bus, { duty: 0.125, freq: midiFreq(notes[(s / 2) % notes.length] + 12), t, dur: spb * 1.6, vol: 0.035 });
    if (def.arp === 'updown' && s % 2 === 0) { const seq = [0, 1, 2, 3, 2, 1, 0, 1]; this.osc(bus, { duty: 0.25, freq: midiFreq(notes[seq[(s / 2) % 8]] + 12), t, dur: spb * 1.8, vol: 0.03 }); }
    if (def.arp === 'pad' && s === 0) for (const m of ch.notes) this.osc(bus, { duty: 0.5, freq: midiFreq(m + 12), t, dur: spb * 15, vol: 0.018, attack: 0.3, release: 0.4 });
    // 低音
    const root = ch.root - 12;
    if (def.bass === 'octave' && s % 2 === 0) this.osc(bus, { duty: 'tri', freq: midiFreq(root + ((s / 2) % 2 ? 12 : 0)), t, dur: spb * 1.7, vol: 0.22 });
    if (def.bass === 'root8' && s % 2 === 0) this.osc(bus, { duty: 'tri', freq: midiFreq(root + (s === 6 || s === 14 ? 7 : 0)), t, dur: spb * 1.6, vol: 0.22 });
    if (def.bass === 'pulse' && s % 4 === 0) this.osc(bus, { duty: 'tri', freq: midiFreq(root + (s === 8 ? 7 : 0)), t, dur: spb * 3, vol: 0.22 });
    if (def.bass === 'long' && s === 0) this.osc(bus, { duty: 'tri', freq: midiFreq(root), t, dur: spb * 15, vol: 0.18, attack: 0.05 });
    // 鼓
    const kick = () => this.osc(bus, { type: 'sine', freq: 140, slide: 40, t, dur: 0.12, vol: 0.4 });
    const snare = () => { this.noise(bus, { t, dur: 0.12, vol: 0.16, filter: 'bandpass', freq: 1800, q: 0.7 }); this.osc(bus, { type: 'triangle', freq: 220, slide: 120, t, dur: 0.05, vol: 0.12 }); };
    const hat = (v = 0.05) => this.noise(bus, { t, dur: 0.03, vol: v, filter: 'highpass', freq: 7000 });
    if (def.drums === 'rock') { if (s === 0 || s === 8 || s === 10) kick(); if (s === 4 || s === 12) snare(); if (s % 2 === 0) hat(); }
    if (def.drums === 'march') { if (s % 4 === 0) kick(); if (s === 4 || s === 12) snare(); if (s === 14 || s === 15) snare(); if (s % 2 === 1) hat(0.03); }
    if (def.drums === 'soft') { if (s === 0) kick(); if (s === 8) hat(0.06); if (s % 4 === 2) hat(0.025); }
  }
}

export const Audio = new AudioEngine();
export const sfx = (n, o) => Audio.sfx(n, o);
