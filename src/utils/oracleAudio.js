class OracleSoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, startOffset, duration, gainPeak = 0.05, type = 'sine') {
    const audio = this.ensureCtx();
    if (!audio) return;
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) this.chime();
    return this.enabled;
  }

  chime() {
    this.playTone(659.25, 0, 0.45, 0.04, 'sine');
    this.playTone(987.77, 0.07, 0.55, 0.03, 'triangle');
  }

  harpReveal() {
    const notes = [392.0, 493.88, 587.33, 739.99, 880.0, 1174.66];
    notes.forEach((n, idx) => {
      this.playTone(n, idx * 0.075, 1.35, 0.045, 'triangle');
      this.playTone(n * 2, idx * 0.075 + 0.02, 0.85, 0.015, 'sine');
    });
  }
}

export const soundFX = new OracleSoundFX();
