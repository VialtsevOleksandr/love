/**
 * Pure Web Audio API warm felt-piano & ambient pad engine + tactile foley SFX.
 * Designed specifically for iOS Safari: `primeOnGesture()` MUST be called
 * synchronously inside a user tap handler BEFORE any `await`.
 */

type AudioContextCtor = typeof AudioContext;

declare global {
  interface Window {
    webkitAudioContext?: AudioContextCtor;
  }
  interface Navigator {
    /** Safari 17+ Audio Session API — lets Web Audio play even with the iPhone silent switch on */
    audioSession?: { type: string };
  }
}

// Cozy Fmaj9 -> Dm9 -> Bbmaj7 -> C6/9 progression (Hz)
const CHORDS: number[][] = [
  [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
  [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
  [116.54, 174.61, 220.0, 293.66, 349.23], // Bbmaj7
  [130.81, 196.0, 220.0, 293.66, 329.63], // C6/9
];

// Gentle felt-piano top-line notes paired with each bar (null = breathe/rest)
const MELODY_BARS: Array<Array<number | null>> = [
  [523.25, null, 659.25, 587.33, null, 523.25, null, 440.0],
  [523.25, null, 587.33, null, 659.25, null, 523.25, null],
  [587.33, null, 523.25, 440.0, null, 466.16, null, 440.0],
  [392.0, null, 440.0, null, 523.25, null, null, null],
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loopTimer: number | null = null;
  private muted = false;
  private started = false;
  private barIndex = 0;
  private beatIndex = 0;
  private visibilityBound = false;

  private readonly handleVisibility = (): void => {
    if (!this.ctx) return;
    if (document.visibilityState === 'hidden') {
      // Pause everything while the tab is in the background (avoids stuttering timers)
      void this.ctx.suspend().catch(() => {});
    } else {
      // iOS leaves the context 'interrupted'/'suspended' after returning — revive it
      void this.ctx.resume().catch(() => {});
    }
  };

  /**
   * Synchronous iOS Safari unlock: create AudioContext, resume, and trigger
   * a silent 1-sample buffer inside the user's tap call stack.
   */
  public primeOnGesture(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;

      // Route Web Audio as media playback so the iPhone silent switch doesn't mute it
      try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
      } catch {
        // Unsupported — ignore
      }

      this.ctx = new Ctor();

      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.72;
      master.connect(this.ctx.destination);
      this.masterGain = master;

      const music = this.ctx.createGain();
      music.gain.value = 0.75;
      music.connect(master);
      this.musicGain = music;

      this.reverbNode = this.createWarmReverb(this.ctx);
      this.reverbNode.connect(music);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (!this.visibilityBound) {
      document.addEventListener('visibilitychange', this.handleVisibility);
      window.addEventListener('pageshow', this.handleVisibility);
      this.visibilityBound = true;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    try {
      const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch {
      // Ignore if context refused
    }
  }

  public startMusic(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      return;
    }
    if (!this.ctx) this.primeOnGesture();
    if (!this.ctx) return;

    this.started = true;
    this.barIndex = 0;
    this.beatIndex = 0;

    // Gentle immediate chord + scheduler (eighth-note ~480ms -> calm ~62 BPM)
    this.scheduleStep();
    this.loopTimer = window.setInterval(() => this.scheduleStep(), 480);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.ctx) this.primeOnGesture();
    if (this.ctx?.state === 'suspended' && !this.muted) {
      void this.ctx.resume();
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.08);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public duck(shouldDuck: boolean): void {
    if (!this.musicGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(shouldDuck ? 0.14 : 0.75, now, 0.25);
  }

  public playLockClick(): void {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = this.ctx.currentTime;

    // Crisp brass latch click
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.055);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.1);

    // Subtle second metallic snap
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1480, now + 0.05);
    osc2.frequency.exponentialRampToValueAtTime(620, now + 0.14);
    g2.gain.setValueAtTime(0.001, now + 0.05);
    g2.gain.linearRampToValueAtTime(0.14, now + 0.056);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc2.connect(g2);
    g2.connect(this.masterGain!);
    osc2.start(now + 0.05);
    osc2.stop(now + 0.2);
  }

  public playPageTurn(): void {
    if (!this.ctx || !this.noiseBuffer || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(460, now + 0.28);
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain!);
    src.start(now);
    src.stop(now + 0.32);
  }

  public playCandleBlow(): void {
    if (!this.ctx || this.muted) return;
    if (this.ctx.state === 'suspended') void this.ctx.resume();

    const now = this.ctx.currentTime;

    // Gentle breath whoosh
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.55);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      src.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      src.start(now);
      src.stop(now + 0.62);
    }

    // Warm sparkling music-box chime arpeggio
    const sparkle = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    sparkle.forEach((freq, idx) => {
      const t = now + 0.16 + idx * 0.095;
      this.playFeltNote(freq, t, 2.2, 0.085, true);
    });
  }

  public dispose(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.visibilityBound) {
      document.removeEventListener('visibilitychange', this.handleVisibility);
      window.removeEventListener('pageshow', this.handleVisibility);
      this.visibilityBound = false;
    }
    this.started = false;
  }

  private scheduleStep(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Pad chord on beat 0 of every bar
    if (this.beatIndex === 0) {
      const chord = CHORDS[this.barIndex];
      chord.forEach((freq, i) => {
        // Soft staggered rolled chord like gentle hands on felt piano
        this.playFeltNote(freq, now + i * 0.06, 3.8, i === 0 ? 0.065 : 0.036, false);
        if (i < 3) {
          this.playAmbientPad(freq, now, 3.9, 0.018);
        }
      });
    }

    // Delicate melody note
    const melody = MELODY_BARS[this.barIndex][this.beatIndex];
    if (melody !== null) {
      this.playFeltNote(melody, now, 1.9, 0.055, true);
    }

    this.beatIndex += 1;
    if (this.beatIndex >= 8) {
      this.beatIndex = 0;
      this.barIndex = (this.barIndex + 1) % CHORDS.length;
    }
  }

  private playFeltNote(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    bright: boolean,
  ): void {
    if (!this.ctx || !this.musicGain) return;

    const osc = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    oscHarm.type = 'sine';
    oscHarm.frequency.setValueAtTime(freq * 2, startTime);
    oscHarm.detune.setValueAtTime(3.5, startTime);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = bright ? 0.24 : 0.11;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright ? 1950 : 950, startTime);
    filter.frequency.exponentialRampToValueAtTime(380, startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);

    env.connect(this.musicGain);
    if (this.reverbNode) {
      const wet = this.ctx.createGain();
      wet.gain.value = bright ? 0.42 : 0.34;
      env.connect(wet);
      wet.connect(this.reverbNode);
    }

    osc.start(startTime);
    oscHarm.start(startTime);
    osc.stop(startTime + duration + 0.08);
    oscHarm.stop(startTime + duration + 0.08);
  }

  private playAmbientPad(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.value = 600;

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 1.1);
    env.gain.setValueAtTime(peakGain * 0.85, startTime + duration - 1.2);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.reverbNode || this.musicGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);
  }

  private createWarmReverb(ctx: AudioContext): ConvolverNode {
    const length = Math.floor(ctx.sampleRate * 2.4);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i += 1) {
        const decay = Math.pow(1 - i / length, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.55;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.7);
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }
}

export const soundEngine = new SoundEngine();
