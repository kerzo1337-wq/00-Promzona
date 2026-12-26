import { SurfaceType } from './Physics';

/**
 * Fully procedural Web Audio API sound engine.
 * Zero external MP3s: generates concrete/yard impulse reverb, gunshots, pump action,
 * brass/hull bounces, rain, lamp hum, footsteps, doors, breaker clunk, radio crackle.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private volume = 0.78;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    // Subtle soft compressor so heavy shotgun blasts feel punchy without clipping
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 8;
    comp.ratio.value = 6;
    comp.attack.value = 0.002;
    comp.release.value = 0.14;
    comp.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = 1.0;
    this.sfxGain.connect(comp);

    // Wet concrete yard/corridor convolution reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createConcreteImpulse(1.55);
    const revWet = this.ctx.createGain();
    revWet.gain.value = 0.34;
    this.reverbNode.connect(revWet);
    revWet.connect(comp);

    this.noiseBuffer = this.createNoiseBuffer(2.0);
    this.startAmbience();
    this.unlocked = true;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setOutdoorAmount(amount: number): void {
    if (!this.rainGain || !this.humGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, amount));
    this.rainGain.gain.setTargetAtTime(0.05 + clamped * 0.09, this.ctx.currentTime, 0.25);
    this.humGain.gain.setTargetAtTime(0.014 + (1 - clamped) * 0.025, this.ctx.currentTime, 0.25);
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  private createConcreteImpulse(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        // Early sharp concrete reflections + smooth dark tail
        const early = i < ctx.sampleRate * 0.09 && i % 420 < 8 ? 0.65 : 0;
        const env = Math.pow(1 - t, 2.75);
        data[i] = ((Math.random() * 2 - 1) * 0.55 + early) * env;
      }
    }
    return buf;
  }

  private startAmbience(): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain) return;

    // Steady night rain over wet asphalt/concrete
    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = this.noiseBuffer;
    this.rainSource.loop = true;

    const rainBp = this.ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.value = 1850;
    rainBp.Q.value = 0.55;

    const rainLp = this.ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.value = 4200;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.12;

    this.rainSource.connect(rainBp);
    rainBp.connect(rainLp);
    rainLp.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    this.rainSource.start();

    // Subtle 100Hz industrial transformer / fluorescent ballast hum
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = 'sawtooth';
    this.humOsc.frequency.value = 50;

    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'bandpass';
    humFilter.frequency.value = 150;
    humFilter.Q.value = 4.0;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.018;

    this.humOsc.connect(humFilter);
    humFilter.connect(this.humGain);
    this.humGain.connect(this.masterGain);
    this.humOsc.start();
  }

  private playNoiseBurst(
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    gainVal: number,
    duration: number,
    sendReverb: number,
    delay = 0
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || !this.reverbNode) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.004, duration * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);

    if (sendReverb > 0) {
      const send = this.ctx.createGain();
      send.gain.value = sendReverb;
      g.connect(send);
      send.connect(this.reverbNode);
    }

    src.start(now);
    src.stop(now + duration + 0.04);
  }

  private playTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    gainVal: number,
    duration: number,
    delay = 0,
    sendReverb = 0
  ): void {
    if (!this.ctx || !this.sfxGain || !this.reverbNode) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.sfxGain);
    if (sendReverb > 0) {
      const send = this.ctx.createGain();
      send.gain.value = sendReverb;
      g.connect(send);
      send.connect(this.reverbNode);
    }
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Heavy 12-gauge pump shotgun blast with yard reverb */
  public playShotgun(volumeScale = 1): void {
    if (!this.ctx) return;
    // Sub punch
    this.playTone('sine', 128, 30, 0.95 * volumeScale, 0.24, 0, 0.3);
    // Low body boom
    this.playNoiseBurst('lowpass', 950, 140, 0.9, 0.95 * volumeScale, 0.36, 0.85);
    // Sharp muzzle crack
    this.playNoiseBurst('bandpass', 2400, 620, 0.8, 0.85 * volumeScale, 0.14, 0.95);
    // Mechanical receiver metallic ring
    this.playNoiseBurst('highpass', 3600, 2200, 2.5, 0.28 * volumeScale, 0.07, 0.25);
  }

  /** Crisp heavy PM 9x18 pistol crack */
  public playPistol(volumeScale = 1): void {
    if (!this.ctx) return;
    this.playTone('triangle', 190, 52, 0.55 * volumeScale, 0.11, 0, 0.2);
    this.playNoiseBurst('bandpass', 1800, 500, 1.1, 0.72 * volumeScale, 0.14, 0.65);
    this.playNoiseBurst('highpass', 4200, 1900, 1.8, 0.34 * volumeScale, 0.06, 0.2);
    // Quick slide clack
    this.playNoiseBurst('bandpass', 3200, 1800, 3.0, 0.22 * volumeScale, 0.04, 0.08, 0.045);
  }

  /** Enemy rifle/carbine distant burst shot */
  public playRifle(volumeScale = 0.65): void {
    if (!this.ctx) return;
    this.playTone('sawtooth', 160, 42, 0.42 * volumeScale, 0.12, 0, 0.3);
    this.playNoiseBurst('bandpass', 2600, 740, 0.95, 0.68 * volumeScale, 0.16, 0.8);
    this.playNoiseBurst('lowpass', 720, 160, 1.0, 0.5 * volumeScale, 0.2, 0.6);
  }

  /** Tactile double pump rack: "CHAK-CHAK" */
  public playPumpRack(): void {
    if (!this.ctx) return;
    this.playNoiseBurst('bandpass', 1950, 920, 3.2, 0.38, 0.065, 0.12, 0);
    this.playTone('square', 620, 290, 0.1, 0.04, 0.01);
    this.playNoiseBurst('bandpass', 1400, 2400, 3.4, 0.42, 0.07, 0.14, 0.13);
    this.playTone('square', 420, 880, 0.12, 0.04, 0.14);
  }

  public playShellInsert(): void {
    this.playNoiseBurst('bandpass', 2100, 1300, 3.0, 0.3, 0.05, 0.05, 0);
    this.playTone('triangle', 980, 460, 0.16, 0.045, 0.015);
  }

  public playMagReload(): void {
    this.playNoiseBurst('bandpass', 1600, 900, 2.8, 0.25, 0.05, 0.08, 0);
    this.playNoiseBurst('bandpass', 2400, 1400, 3.2, 0.35, 0.06, 0.12, 0.38);
    this.playNoiseBurst('highpass', 3000, 2200, 2.6, 0.32, 0.05, 0.12, 0.72);
    this.playTone('square', 720, 310, 0.11, 0.035, 0.73);
  }

  public playDryClick(): void {
    this.playNoiseBurst('highpass', 3400, 2100, 4.0, 0.22, 0.03, 0.04);
    this.playTone('triangle', 1200, 500, 0.1, 0.025);
  }

  public playShellBounce(isShotgun: boolean): void {
    if (isShotgun) {
      // Plastic hull dull hollow clack
      this.playNoiseBurst('bandpass', 1250, 720, 2.5, 0.11, 0.04, 0.08);
      this.playTone('triangle', 480, 280, 0.05, 0.035);
    } else {
      // Brass casing crisp metallic ping
      const f = 3900 + Math.random() * 900;
      this.playTone('sine', f, f * 0.92, 0.045, 0.075, 0, 0.08);
      this.playNoiseBurst('highpass', 4800, 3200, 3.0, 0.07, 0.02, 0.04);
    }
  }

  public playFootstep(surface: SurfaceType, sprint: boolean): void {
    const scale = sprint ? 1.0 : 0.68;
    const jitter = 0.85 + Math.random() * 0.3;
    switch (surface) {
      case 'asphalt':
        this.playNoiseBurst('bandpass', 920 * jitter, 320, 1.4, 0.17 * scale, 0.085, 0.12);
        this.playTone('sine', 75, 42, 0.08 * scale, 0.07);
        break;
      case 'tile':
        this.playNoiseBurst('bandpass', 2100 * jitter, 900, 2.0, 0.16 * scale, 0.06, 0.22);
        this.playTone('triangle', 220 * jitter, 90, 0.06 * scale, 0.05);
        break;
      case 'metal':
        this.playNoiseBurst('bandpass', 2400 * jitter, 1100, 3.8, 0.2 * scale, 0.09, 0.25);
        this.playTone('square', 360 * jitter, 180, 0.05 * scale, 0.07);
        break;
      default:
        this.playNoiseBurst('bandpass', 1200 * jitter, 420, 1.6, 0.16 * scale, 0.075, 0.18);
        break;
    }
  }

  public playImpact(surface: SurfaceType): void {
    if (surface === 'metal') {
      const f = 1400 + Math.random() * 800;
      this.playTone('triangle', f, f * 0.55, 0.18, 0.14, 0, 0.3);
      this.playNoiseBurst('highpass', 3000, 1600, 2.2, 0.2, 0.07, 0.2);
    } else if (surface === 'glass') {
      this.playNoiseBurst('highpass', 4000, 2400, 1.5, 0.32, 0.16, 0.3);
    } else if (surface === 'drywall' || surface === 'wood') {
      this.playNoiseBurst('bandpass', 950, 280, 1.3, 0.28, 0.11, 0.16);
    } else {
      this.playNoiseBurst('bandpass', 1450, 420, 1.5, 0.24, 0.09, 0.18);
    }
  }

  public playFleshHit(isHeadshot: boolean): void {
    this.playNoiseBurst('lowpass', 650, 140, 1.1, 0.34, 0.09, 0.08);
    this.playTone('sine', isHeadshot ? 175 : 110, 48, isHeadshot ? 0.36 : 0.22, 0.09);
    if (isHeadshot) {
      this.playNoiseBurst('bandpass', 3400, 1800, 2.4, 0.28, 0.06, 0.18);
    }
  }

  public playPlayerDamage(): void {
    this.playTone('sine', 95, 36, 0.6, 0.22);
    this.playNoiseBurst('lowpass', 800, 160, 1.0, 0.48, 0.16, 0.1);
  }

  public playKick(hitSomething: boolean): void {
    this.playNoiseBurst('lowpass', 480, 130, 1.2, 0.45, 0.14, 0.2);
    if (hitSomething) {
      this.playTone('sine', 120, 34, 0.72, 0.22, 0, 0.38);
      this.playNoiseBurst('bandpass', 1100, 260, 1.1, 0.55, 0.22, 0.55);
    }
  }

  public playDoorOpen(): void {
    this.playTone('sawtooth', 165, 118, 0.09, 0.38, 0, 0.22);
    this.playNoiseBurst('bandpass', 680, 420, 4.0, 0.18, 0.25, 0.2);
  }

  public playBreakerOn(): void {
    // Heavy industrial lever clunk + rising transformer power hum
    this.playNoiseBurst('bandpass', 1600, 420, 2.0, 0.58, 0.14, 0.45);
    this.playTone('square', 95, 55, 0.45, 0.16, 0.02);
    this.playTone('sawtooth', 60, 180, 0.18, 0.9, 0.12, 0.3);
    this.playTone('sine', 120, 240, 0.22, 0.75, 0.12, 0.25);
  }

  public playRadioStatic(): void {
    this.playNoiseBurst('bandpass', 1700, 1350, 2.8, 0.24, 0.95, 0.15);
    this.playTone('sine', 1020, 1020, 0.14, 0.08, 0.02);
    this.playTone('sine', 1420, 1420, 0.12, 0.07, 0.14);
    this.playTone('sine', 960, 960, 0.14, 0.12, 0.72);
  }

  public playEnemyAlert(kind: 'guard' | 'breacher' | 'rifleman'): void {
    // Short tactical radio squelch + low menacing cue
    this.playNoiseBurst('bandpass', 2200, 1400, 3.0, 0.16, 0.09, 0.25);
    if (kind === 'breacher') {
      this.playTone('sawtooth', 145, 98, 0.15, 0.22, 0.02, 0.3);
      // Warning rack telegraph before shotgun blast!
      this.playNoiseBurst('bandpass', 1800, 1100, 3.4, 0.26, 0.08, 0.28, 0.11);
    } else if (kind === 'rifleman') {
      this.playTone('square', 420, 280, 0.1, 0.08, 0.02, 0.2);
    } else {
      this.playTone('triangle', 340, 210, 0.12, 0.1, 0.02, 0.2);
    }
  }

  public playPickup(): void {
    this.playTone('triangle', 540, 820, 0.16, 0.09, 0);
    this.playTone('sine', 810, 1080, 0.12, 0.11, 0.07);
  }

  public playFlashlight(): void {
    this.playNoiseBurst('highpass', 3800, 2600, 3.5, 0.18, 0.025, 0.05);
    this.playTone('square', 1100, 650, 0.08, 0.02);
  }

  public playGateOpen(): void {
    this.playTone('sawtooth', 72, 62, 0.22, 1.4, 0, 0.4);
    this.playNoiseBurst('bandpass', 420, 260, 2.0, 0.32, 1.3, 0.45);
  }

  public dispose(): void {
    try {
      this.rainSource?.stop();
      this.humOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already closed contexts
    }
    this.unlocked = false;
  }
}
