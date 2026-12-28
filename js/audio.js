class MagicAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  tone(freq, dur = 0.14, type = 'sine', vol = 0.15, endFreq = null, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  step() {
    this.tone(240 + Math.random() * 50, 0.05, 'triangle', 0.06, 130);
  }

  chime() {
    this.tone(660, 0.12, 'triangle', 0.12, 880);
    this.tone(990, 0.16, 'sine', 0.1, null, 0.06);
  }

  pageFlip() {
    this.tone(320, 0.12, 'sine', 0.1, 680);
    this.tone(540, 0.1, 'triangle', 0.08, 920, 0.05);
  }

  spellHit() {
    this.tone(523.25, 0.12, 'triangle', 0.18, 1046.5, 0);
    this.tone(659.25, 0.16, 'sine', 0.16, 1318.5, 0.07);
    this.tone(1046.5, 0.22, 'triangle', 0.15, null, 0.15);
  }

  wrong() {
    this.tone(260, 0.18, 'sawtooth', 0.1, 175, 0);
    this.tone(190, 0.22, 'triangle', 0.1, 130, 0.1);
  }

  hatch() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.18, null, i * 0.085));
  }

  coin() {
    this.tone(1320, 0.08, 'triangle', 0.14, 1760, 0);
    this.tone(1980, 0.18, 'sine', 0.13, 2093, 0.05);
  }

  speak(text) {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'zh-TW';
      utt.rate = 0.96;
      window.speechSynthesis.speak(utt);
    } catch (_) {}
  }
}

export const audio = new MagicAudio();
