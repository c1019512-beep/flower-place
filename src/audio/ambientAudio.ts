import type {SoundType} from '../types/garden';

/**
 * Procedural Web Audio API ambient soundscape engine for 꽃자리.
 * Generates natural rain, soft forest breeze, and meditative felt piano
 * completely offline with smooth gain fading and default muted state.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: number[] = [];
  private currentSound: SoundType = 'off';
  private volume = 0.45;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const seconds = 4;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const output = buffer.getChannelData(channel);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private cleanupSources(): void {
    for (const id of this.timers) {
      window.clearInterval(id);
      window.clearTimeout(id);
    }
    this.timers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
      } catch {
        // Ignore already stopped sources
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    this.activeNodes = [];
  }

  private startRain(ctx: AudioContext, destination: AudioNode): void {
    const buffer = this.getPinkNoiseBuffer(ctx);

    // Layer 1: Warm steady rain veil
    const source1 = ctx.createBufferSource();
    source1.buffer = buffer;
    source1.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1350;
    lp.Q.value = 0.5;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 210;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.82;

    // Gentle breathing swell
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 180;
    lfo.connect(lfoDepth);
    lfoDepth.connect(lp.frequency);

    source1.connect(hp);
    hp.connect(lp);
    lp.connect(rainGain);
    rainGain.connect(destination);

    source1.start();
    lfo.start();

    this.activeNodes.push(source1, lp, hp, rainGain, lfo, lfoDepth);

    // Layer 2: Soft window raindrop resonances
    const scheduleDroplet = () => {
      if (this.currentSound !== 'rain' || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      const freq = 900 + Math.random() * 1400;
      filter.frequency.value = freq;
      filter.Q.value = 4;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, now + 0.09);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.018 + Math.random() * 0.016, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc.connect(filter);
      filter.connect(g);
      g.connect(destination);
      osc.start(now);
      osc.stop(now + 0.13);

      const nextMs = 280 + Math.random() * 920;
      const tid = window.setTimeout(scheduleDroplet, nextMs);
      this.timers.push(tid);
    };

    const tid = window.setTimeout(scheduleDroplet, 350);
    this.timers.push(tid);
  }

  private startForest(ctx: AudioContext, destination: AudioNode): void {
    const buffer = this.getPinkNoiseBuffer(ctx);

    // Layer 1: Soft breeze through foliage
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.value = 520;
    windBp.Q.value = 0.85;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.07;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 240;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windBp.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0.56;

    windSrc.connect(windBp);
    windBp.connect(windGain);
    windGain.connect(destination);

    windSrc.start();
    windLfo.start();

    this.activeNodes.push(windSrc, windBp, windLfo, windLfoGain, windGain);

    // Layer 2: Distant gentle forest bird calls (soft sine glides)
    const scheduleBird = () => {
      if (this.currentSound !== 'forest' || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = [1975, 2217, 2489, 2637, 2960];
      const baseFreq = notes[Math.floor(Math.random() * notes.length)];
      const chirps = Math.random() > 0.45 ? 2 : 1;

      for (let i = 0; i < chirps; i++) {
        const start = now + i * 0.22;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq * (i === 0 ? 0.94 : 1.04), start);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * (i === 0 ? 1.08 : 0.96), start + 0.16);

        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.022, start + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

        osc.connect(g);
        g.connect(destination);
        osc.start(start);
        osc.stop(start + 0.24);
      }

      const nextMs = 2600 + Math.random() * 4200;
      const tid = window.setTimeout(scheduleBird, nextMs);
      this.timers.push(tid);
    };

    const tid = window.setTimeout(scheduleBird, 1100);
    this.timers.push(tid);
  }

  private startPiano(ctx: AudioContext, destination: AudioNode): void {
    // Simple warm echo delay line for felt piano resonance
    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.42;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    const wetFilter = ctx.createBiquadFilter();
    wetFilter.type = 'lowpass';
    wetFilter.frequency.value = 1400;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.42;

    delay.connect(wetFilter);
    wetFilter.connect(feedback);
    feedback.connect(delay);
    wetFilter.connect(wetGain);
    wetGain.connect(destination);

    this.activeNodes.push(delay, feedback, wetFilter, wetGain);

    // Warm C major 9 / F major 7 pentatonic palette (Hz)
    const chords = [
      [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
      [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
      [174.61, 261.63, 329.63, 440.0, 523.25], // Fmaj7
      [196.0, 293.66, 392.0, 440.0, 587.33], // G6/9
    ];

    let chordIndex = 0;
    let step = 0;

    const playNote = (freq: number, velocity: number, duration: number, startOffset = 0) => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + startOffset;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);
      osc2.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.16;

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1800, freq * 3.4), now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), now + duration * 0.7);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(velocity, now + 0.045);
      env.gain.exponentialRampToValueAtTime(velocity * 0.35, now + duration * 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(env);

      env.connect(destination);
      env.connect(delay);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.05);
      osc2.stop(now + duration + 0.05);
    };

    const schedulePhrase = () => {
      if (this.currentSound !== 'piano' || !this.ctx) return;
      const chord = chords[chordIndex % chords.length];

      if (step % 4 === 0) {
        // Gentle root + fifth pad foundation
        playNote(chord[0], 0.11, 4.8, 0);
        playNote(chord[2], 0.08, 4.4, 0.25);
      } else {
        // Delicate melody note
        const pick = chord[1 + Math.floor(Math.random() * (chord.length - 1))];
        const octaveLift = Math.random() > 0.65 ? 2 : 1;
        playNote(pick * octaveLift, 0.085, 3.6, 0);
        if (Math.random() > 0.55) {
          const second = chord[Math.floor(Math.random() * chord.length)];
          playNote(second, 0.06, 3.2, 0.65);
        }
      }

      step += 1;
      if (step % 4 === 0) {
        chordIndex = (chordIndex + 1) % chords.length;
      }

      const nextMs = 2100 + Math.random() * 1400;
      const tid = window.setTimeout(schedulePhrase, nextMs);
      this.timers.push(tid);
    };

    schedulePhrase();
  }

  public setSound(sound: SoundType): void {
    if (this.currentSound === sound) return;
    this.currentSound = sound;

    if (sound === 'off') {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + 0.35);
      }
      const tid = window.setTimeout(() => {
        if (this.currentSound === 'off') {
          this.cleanupSources();
        }
      }, 380);
      this.timers.push(tid);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.cleanupSources();

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(0.0001, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.8);

    if (sound === 'rain') {
      this.startRain(ctx, this.masterGain);
    } else if (sound === 'forest') {
      this.startForest(ctx, this.masterGain);
    } else if (sound === 'piano') {
      this.startPiano(ctx, this.masterGain);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.currentSound !== 'off') {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.12);
    }
  }

  public stop(): void {
    this.setSound('off');
  }
}

export const ambientAudio = new AmbientAudioEngine();
