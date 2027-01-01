class SoundEngine {
  private ctx: AudioContext | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private muted = false;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.muted) {
      this.startAmbient();
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(muted ? 0 : 0.022, this.ctx.currentTime, 0.2);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startAmbient() {
    if (!this.ctx || this.droneOsc) return;
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48, this.ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, this.ctx.currentTime);
      gain.gain.setValueAtTime(this.muted ? 0 : 0.022, this.ctx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.droneOsc = osc;
      this.droneGain = gain;
    } catch {
      // Ignore audio startup failures on restricted browsers
    }
  }

  public playTone(
    freq: number,
    type: OscillatorType = 'sine',
    duration = 0.08,
    volume = 0.06,
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  public playTypeTick() {
    this.playTone(340 + Math.random() * 90, 'triangle', 0.018, 0.016);
  }

  public playSelect() {
    this.playTone(540, 'sine', 0.09, 0.055);
    setTimeout(() => this.playTone(720, 'sine', 0.06, 0.03), 45);
  }

  public playGlitch() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        this.playTone(90 + Math.random() * 480, 'sawtooth', 0.05, 0.05);
      }, i * 42);
    }
  }

  public playHeartbeat() {
    this.playTone(62, 'sine', 0.16, 0.18);
    setTimeout(() => this.playTone(52, 'sine', 0.18, 0.12), 185);
  }

  public playQteHit(progressRatio: number) {
    this.playTone(220 + progressRatio * 420, 'square', 0.05, 0.06);
  }

  public playEnding(isPositive: boolean) {
    const notes = isPositive ? [261.6, 329.6, 392.0, 523.3] : [196.0, 185.0, 146.8, 110.0];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, isPositive ? 'sine' : 'triangle', 0.6, 0.065), idx * 140);
    });
  }

  public dispose() {
    try {
      this.droneOsc?.stop();
      this.droneOsc?.disconnect();
    } catch {
      // Ignore cleanup errors
    }
    this.droneOsc = null;
    this.droneGain = null;
  }
}

export const soundEngine = new SoundEngine();
