import { SurfaceType } from './Physics';

export type ReloadStageSound =
  | 'magOut'
  | 'pouch'
  | 'magIn'
  | 'shellInsert'
  | 'pumpRack'
  | 'boltRack'
  | 'coverOpen'
  | 'coverClose';

/**
 * Grounded, bassy procedural Web Audio engine.
 * - Analog soft-clipped saturation stage for visceral chest-punch gunshots & blasts.
 * - Zero sci-fi sweeps, zero UFO shell pings, zero sawtooth fart zombie voices.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private punchBus: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private rainSourceLow: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private rainLfo: OscillatorNode | null = null;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private volume = 0.78;
  private sfxVolume = 1.0;
  private ambienceVolume = 0.65;
  private uiVolume = 0.8;
  private weatherBedOutdoor = 0.16;
  private weatherBedIndoor = 0.04;
  private humBedScale = 1.0;
  private unlocked = false;

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);

    // Master tactical limiter/compressor
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -9;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.0018;
    comp.release.value = 0.16;
    comp.connect(this.masterGain);

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.sfxGain.connect(comp);

    // Dedicated warm-saturated punch bus for gunfire & blasts
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.createSoftClipCurve(2.2);
    shaper.oversample = '2x';
    const lowShelf = this.ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 115;
    lowShelf.gain.value = 4.5;

    this.punchBus = this.ctx.createGain();
    this.punchBus.gain.value = 1.0;
    this.punchBus.connect(lowShelf);
    lowShelf.connect(shaper);
    shaper.connect(this.sfxGain);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.value = this.ambienceVolume;
    this.ambienceGain.connect(this.masterGain);

    this.uiGain = this.ctx.createGain();
    this.uiGain.gain.value = this.uiVolume;
    this.uiGain.connect(this.masterGain);

    // Wet concrete yard/shaft impulse reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createConcreteImpulse(1.45);
    const revWet = this.ctx.createGain();
    revWet.gain.value = 0.34;
    this.reverbNode.connect(revWet);
    revWet.connect(comp);

    this.noiseBuffer = this.createNoiseBuffer(2.0);
    this.pinkNoiseBuffer = this.createPinkNoiseBuffer(4.0);
    this.startAmbience();
    this.unlocked = true;
  }

  private createSoftClipCurve(amount: number): Float32Array<ArrayBuffer> {
    const n = 2048;
    const buf = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buf);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.03);
    }
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
    }
  }

  public setAmbienceVolume(v: number): void {
    this.ambienceVolume = Math.max(0, Math.min(1, v));
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(this.ambienceVolume, this.ctx.currentTime, 0.05);
    }
  }

  public setUiVolume(v: number): void {
    this.uiVolume = Math.max(0, Math.min(1, v));
    if (this.uiGain && this.ctx) {
      this.uiGain.gain.setTargetAtTime(this.uiVolume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public setWeatherProfile(type: string): void {
    switch (type) {
      case 'thunderstorm':
        this.weatherBedOutdoor = 0.24;
        this.weatherBedIndoor = 0.08;
        this.humBedScale = 0.55;
        break;
      case 'rain':
        this.weatherBedOutdoor = 0.18;
        this.weatherBedIndoor = 0.05;
        this.humBedScale = 0.7;
        break;
      case 'overcast_dust':
      case 'sand_haze':
        this.weatherBedOutdoor = 0.042;
        this.weatherBedIndoor = 0.008;
        this.humBedScale = 0.85;
        break;
      case 'heavy_fog':
        this.weatherBedOutdoor = 0.032;
        this.weatherBedIndoor = 0.01;
        this.humBedScale = 1.0;
        break;
      case 'light_snow':
      case 'blizzard':
        this.weatherBedOutdoor = type === 'blizzard' ? 0.1 : 0.04;
        this.weatherBedIndoor = 0.01;
        this.humBedScale = 0.5;
        break;
      case 'indoor_dust':
        this.weatherBedOutdoor = 0.015;
        this.weatherBedIndoor = 0.009;
        this.humBedScale = 1.25;
        break;
      default:
        this.weatherBedOutdoor = 0.025;
        this.weatherBedIndoor = 0.006;
        this.humBedScale = 0.7;
        break;
    }
    this.setOutdoorAmount(1.0);
  }

  public setOutdoorAmount(amount: number): void {
    if (!this.rainGain || !this.humGain || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, amount));
    const bed = this.weatherBedIndoor + clamped * (this.weatherBedOutdoor - this.weatherBedIndoor);
    this.rainGain.gain.setTargetAtTime(bed, this.ctx.currentTime, 0.25);
    this.humGain.gain.setTargetAtTime((0.008 + (1 - clamped) * 0.018) * this.humBedScale, this.ctx.currentTime, 0.25);
  }

  public playThunder(): void {
    if (!this.ctx || !this.pinkNoiseBuffer || !this.ambienceGain) return;
    const now = this.ctx.currentTime + 0.35 + Math.random() * 0.5;
    const src = this.ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(175, now);
    lp.frequency.exponentialRampToValueAtTime(48, now + 2.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.7, now + 0.16);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.ambienceGain);
    src.start(now);
    src.stop(now + 3.3);
  }

  /** Massive multi-stage barrel explosion with chest-shaking sub drop & shrapnel debris */
  public playExplosion(): void {
    if (!this.ctx || !this.punchBus) return;
    // Sub pressure drop
    this.playPunchTone('sine', 108, 22, 1.35, 0.85, 0, 0.55);
    this.playPunchTone('triangle', 74, 24, 1.15, 0.68, 0.02, 0.4);
    // Fiery pressure blast wave
    this.playNoiseBurst('lowpass', 980, 62, 0.75, 1.35, 1.25, 0.95, 0, true);
    this.playNoiseBurst('bandpass', 2100, 180, 0.7, 1.05, 0.52, 0.85, 0, true);
    // Sharp initial detonation crack
    this.playNoiseBurst('highpass', 1800, 750, 1.2, 0.82, 0.12, 0.65, 0, true);
    // Cascading metallic debris / dirt chunks hitting floor
    for (let i = 0; i < 4; i++) {
      const delay = 0.18 + i * 0.13 + Math.random() * 0.08;
      this.playNoiseBurst('bandpass', 1200 + Math.random() * 900, 320, 1.8, 0.24 - i * 0.04, 0.14, 0.35, delay);
    }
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

  private createPinkNoiseBuffer(durationSec: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.07;
        b6 = white * 0.115926;
      }
      const fade = Math.min(2048, Math.floor(len * 0.04));
      for (let i = 0; i < fade; i++) {
        const k = i / fade;
        const tailIdx = len - fade + i;
        data[i] = data[tailIdx] * (1 - k) + data[i] * k;
      }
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
        const early = i < ctx.sampleRate * 0.085 && i % 390 < 7 ? 0.58 : 0;
        const env = Math.pow(1 - t, 2.85);
        data[i] = ((Math.random() * 2 - 1) * 0.55 + early) * env;
      }
    }
    return buf;
  }

  private startAmbience(): void {
    if (!this.ctx || !this.pinkNoiseBuffer || !this.ambienceGain) return;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.16;
    this.rainGain.connect(this.ambienceGain);

    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = this.pinkNoiseBuffer;
    this.rainSource.loop = true;

    const rainHp = this.ctx.createBiquadFilter();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 180;
    rainHp.Q.value = 0.5;

    const rainLp1 = this.ctx.createBiquadFilter();
    rainLp1.type = 'lowpass';
    rainLp1.frequency.value = 1550;
    rainLp1.Q.value = 0.45;

    this.rainLfo = this.ctx.createOscillator();
    this.rainLfo.type = 'sine';
    this.rainLfo.frequency.value = 0.11;
    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.value = 240;
    this.rainLfo.connect(lfoDepth);
    lfoDepth.connect(rainLp1.frequency);

    const rainLayer1Gain = this.ctx.createGain();
    rainLayer1Gain.gain.value = 0.85;

    this.rainSource.connect(rainHp);
    rainHp.connect(rainLp1);
    rainLp1.connect(rainLayer1Gain);
    rainLayer1Gain.connect(this.rainGain);
    this.rainSource.start();
    this.rainLfo.start();

    this.rainSourceLow = this.ctx.createBufferSource();
    this.rainSourceLow.buffer = this.pinkNoiseBuffer;
    this.rainSourceLow.loop = true;
    this.rainSourceLow.playbackRate.value = 0.72;

    const lowLp = this.ctx.createBiquadFilter();
    lowLp.type = 'lowpass';
    lowLp.frequency.value = 390;
    lowLp.Q.value = 0.6;

    const rainLayer2Gain = this.ctx.createGain();
    rainLayer2Gain.gain.value = 0.55;

    this.rainSourceLow.connect(lowLp);
    lowLp.connect(rainLayer2Gain);
    rainLayer2Gain.connect(this.rainGain);
    this.rainSourceLow.start();

    // Soft filtered sub-ambient rumble instead of audible buzzing oscillator
    this.humOsc = this.ctx.createOscillator();
    this.humOsc.type = 'sine';
    this.humOsc.frequency.value = 54;

    const humFilter = this.ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 110;
    humFilter.Q.value = 1.0;

    this.humGain = this.ctx.createGain();
    this.humGain.gain.value = 0.012;

    this.humOsc.connect(humFilter);
    humFilter.connect(this.humGain);
    this.humGain.connect(this.ambienceGain);
    this.humOsc.start();
  }

  /** Dry mechanical polymer switch click — zero cosmic bleeps */
  public playUiClick(): void {
    if (!this.ctx || !this.uiGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1650;
    bp.Q.value = 2.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.uiGain);
    src.start(now);
    src.stop(now + 0.03);
  }

  private playNoiseBurst(
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    gainVal: number,
    duration: number,
    sendReverb: number,
    delay = 0,
    usePunchBus = false
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || !this.reverbNode) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(30, freqStart), now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + Math.min(0.0035, duration * 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(usePunchBus && this.punchBus ? this.punchBus : this.sfxGain);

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
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), now + duration);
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

  private playPunchTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    gainVal: number,
    duration: number,
    delay = 0,
    sendReverb = 0
  ): void {
    if (!this.ctx || !this.punchBus || !this.reverbNode) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, freqEnd), now + duration);
    }
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.punchBus);
    if (sendReverb > 0) {
      const send = this.ctx.createGain();
      send.gain.value = sendReverb;
      g.connect(send);
      send.connect(this.reverbNode);
    }
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playShotgun(volumeScale = 1): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 112, 26, 1.05 * volumeScale, 0.28, 0, 0.35);
    this.playNoiseBurst('lowpass', 780, 92, 0.85, 1.05 * volumeScale, 0.38, 0.88, 0, true);
    this.playNoiseBurst('bandpass', 2200, 480, 0.78, 0.9 * volumeScale, 0.16, 0.95, 0, true);
    this.playNoiseBurst('highpass', 3400, 1900, 2.2, 0.24 * volumeScale, 0.045, 0.2, 0.01);
  }

  public playPistol(volumeScale = 1): void {
    if (!this.ctx) return;
    this.playPunchTone('triangle', 148, 38, 0.65 * volumeScale, 0.12, 0, 0.2);
    this.playNoiseBurst('bandpass', 1850, 440, 0.95, 0.78 * volumeScale, 0.13, 0.65, 0, true);
    this.playNoiseBurst('lowpass', 580, 110, 0.9, 0.62 * volumeScale, 0.15, 0.45, 0, true);
    // Dry steel slide snap
    this.playNoiseBurst('bandpass', 3100, 2400, 2.8, 0.2 * volumeScale, 0.032, 0.08, 0.04);
  }

  public playRifle(volumeScale = 0.65): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 132, 34, 0.55 * volumeScale, 0.14, 0, 0.25);
    this.playNoiseBurst('bandpass', 2300, 560, 0.9, 0.72 * volumeScale, 0.16, 0.8, 0, true);
    this.playNoiseBurst('lowpass', 640, 120, 0.95, 0.56 * volumeScale, 0.2, 0.55, 0, true);
  }

  public playCarbine(volumeScale = 0.92): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 138, 32, 0.68 * volumeScale, 0.13, 0, 0.28);
    this.playNoiseBurst('bandpass', 2600, 540, 0.85, 0.86 * volumeScale, 0.14, 0.78, 0, true);
    this.playNoiseBurst('lowpass', 680, 115, 0.95, 0.72 * volumeScale, 0.18, 0.58, 0, true);
    this.playNoiseBurst('bandpass', 3600, 2600, 2.6, 0.2 * volumeScale, 0.03, 0.12, 0.025);
  }

  public playSmg(volumeScale = 0.85): void {
    if (!this.ctx) return;
    this.playPunchTone('triangle', 155, 42, 0.55 * volumeScale, 0.09, 0, 0.18);
    this.playNoiseBurst('bandpass', 2050, 520, 1.1, 0.72 * volumeScale, 0.09, 0.48, 0, true);
    this.playNoiseBurst('lowpass', 520, 125, 0.9, 0.5 * volumeScale, 0.1, 0.3, 0, true);
    this.playNoiseBurst('bandpass', 3400, 2400, 2.6, 0.16 * volumeScale, 0.024, 0.08, 0.02);
  }

  public playSniper(volumeScale = 1.0): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 120, 22, 1.1 * volumeScale, 0.28, 0, 0.45);
    this.playNoiseBurst('lowpass', 1020, 88, 0.75, 1.08 * volumeScale, 0.44, 0.95, 0, true);
    this.playNoiseBurst('bandpass', 3200, 540, 0.78, 0.95 * volumeScale, 0.18, 0.95, 0, true);
    this.playNoiseBurst('bandpass', 3900, 2200, 2.4, 0.26 * volumeScale, 0.045, 0.2, 0.02);
  }

  public playAutoShotgun(volumeScale = 0.96): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 118, 28, 0.95 * volumeScale, 0.22, 0, 0.28);
    this.playNoiseBurst('lowpass', 820, 110, 0.9, 0.96 * volumeScale, 0.28, 0.78, 0, true);
    this.playNoiseBurst('bandpass', 2100, 490, 0.85, 0.82 * volumeScale, 0.13, 0.82, 0, true);
  }

  public playLmg(volumeScale = 0.94): void {
    if (!this.ctx) return;
    this.playPunchTone('sine', 132, 30, 0.82 * volumeScale, 0.16, 0, 0.32);
    this.playNoiseBurst('lowpass', 760, 105, 0.9, 0.86 * volumeScale, 0.21, 0.72, 0, true);
    this.playNoiseBurst('bandpass', 2450, 510, 0.82, 0.88 * volumeScale, 0.15, 0.8, 0, true);
  }

  public playDmr(volumeScale = 0.85): void {
    if (!this.ctx) return;
    // Suppressed thump: deep mechanical action + dry pressure puff
    this.playPunchTone('sine', 132, 42, 0.44 * volumeScale, 0.085, 0, 0.12);
    this.playNoiseBurst('lowpass', 720, 190, 1.0, 0.46 * volumeScale, 0.08, 0.18, 0, true);
    this.playNoiseBurst('bandpass', 1800, 1100, 2.2, 0.24 * volumeScale, 0.04, 0.08, 0.012);
  }

  /** Parameterized bassy acoustic synthesis for all 50 weapons */
  public playWeaponFire(
    profile: {
      family: string;
      pitchMul: number;
      punchGain: number;
      crackFreq: number;
      bodyFreq: number;
      tailSec: number;
      suppressed?: boolean;
      mechDelay?: number;
    },
    volumeScale = 1
  ): void {
    if (!this.ctx) return;
    const p = profile.pitchMul;
    const v = volumeScale;
    if (profile.suppressed) {
      this.playPunchTone('sine', 128 * p, 38 * p, 0.46 * profile.punchGain * v, 0.09, 0, 0.12);
      this.playNoiseBurst('lowpass', Math.max(420, profile.bodyFreq), 160, 0.95, 0.48 * v, Math.max(0.07, profile.tailSec), 0.2, 0, true);
      this.playNoiseBurst('bandpass', 2200 * p, 1400, 2.6, 0.22 * v, 0.032, 0.07, 0.018);
      return;
    }

    const rev = profile.family === 'sniper' || profile.family === 'shotgun' ? 0.92 : profile.family === 'lmg' ? 0.8 : 0.68;
    const lowStart = Math.max(76, 128 * p);
    const lowEnd = Math.max(20, 27 * p);

    // Deep sub chest thump
    this.playPunchTone('sine', lowStart, lowEnd, 0.95 * profile.punchGain * v, Math.min(0.28, profile.tailSec * 0.72), 0, 0.34);
    // Mid-low propellant body punch (filtered noise, zero buzz)
    this.playNoiseBurst('lowpass', Math.min(950, profile.bodyFreq * 0.78), 88, 0.85, 0.92 * profile.punchGain * v, profile.tailSec, rev * 0.85, 0, true);
    // Crisp high-energy muzzle crack
    this.playNoiseBurst('bandpass', profile.crackFreq * 0.92, Math.max(280, 520 * p), 0.82, 0.88 * v, Math.min(0.19, profile.tailSec * 0.58), rev, 0, true);
    // Mechanical bolt snap
    this.playNoiseBurst('bandpass', 3200 * p, 2200, 2.8, 0.22 * v, 0.032, 0.14, 0.02);

    if (profile.mechDelay && profile.mechDelay > 0) {
      this.playNoiseBurst('bandpass', 2100 * p, 1250, 2.8, 0.26 * v, 0.048, 0.14, profile.mechDelay);
    }
  }

  /** Synced stage-by-stage mechanical weapon reload foley (CODM-style) */
  public playReloadStage(stage: ReloadStageSound): void {
    if (!this.ctx) return;
    switch (stage) {
      case 'magOut':
        // Latch release click + hollow mag slide friction
        this.playNoiseBurst('bandpass', 2200, 1450, 3.2, 0.26, 0.038, 0.08, 0);
        this.playNoiseBurst('bandpass', 1100, 620, 2.0, 0.24, 0.09, 0.06, 0.025);
        break;
      case 'pouch':
        // Chest rig nylon pouch rustle
        this.playNoiseBurst('bandpass', 950, 1400, 1.4, 0.15, 0.09, 0.04, 0);
        break;
      case 'magIn':
        // Firm magwell slam + sharp latch lock
        this.playNoiseBurst('lowpass', 520, 140, 1.1, 0.42, 0.065, 0.1, 0, true);
        this.playNoiseBurst('bandpass', 2600, 1800, 3.2, 0.34, 0.045, 0.12, 0.015);
        this.playTone('triangle', 260, 130, 0.14, 0.04, 0);
        break;
      case 'shellInsert':
        // Thumb pushing 12G shell past tube latch
        this.playNoiseBurst('bandpass', 2350, 1650, 3.4, 0.26, 0.042, 0.08, 0);
        this.playTone('triangle', 540, 310, 0.12, 0.036, 0.012);
        break;
      case 'pumpRack':
        this.playPumpRack();
        break;
      case 'boltRack':
        // Crisp 2-stage steel bolt pull & release slam
        this.playNoiseBurst('bandpass', 2300, 1550, 3.2, 0.3, 0.05, 0.1, 0);
        this.playNoiseBurst('bandpass', 2900, 1950, 3.4, 0.36, 0.055, 0.14, 0.11);
        this.playTone('triangle', 320, 155, 0.15, 0.04, 0.115);
        break;
      case 'coverOpen':
        this.playNoiseBurst('bandpass', 1800, 1200, 3.0, 0.3, 0.075, 0.1, 0);
        break;
      case 'coverClose':
        this.playNoiseBurst('lowpass', 620, 180, 1.2, 0.44, 0.07, 0.14, 0, true);
        this.playNoiseBurst('bandpass', 2500, 1900, 3.4, 0.28, 0.04, 0.1, 0.01);
        break;
    }
  }

  /** Tactile double pump rack: "CHAK-CHAK" */
  public playPumpRack(): void {
    if (!this.ctx) return;
    this.playNoiseBurst('bandpass', 1950, 1180, 3.0, 0.34, 0.058, 0.12, 0);
    this.playNoiseBurst('lowpass', 480, 180, 1.2, 0.22, 0.045, 0.08, 0.01);
    this.playNoiseBurst('bandpass', 1550, 2450, 3.2, 0.38, 0.062, 0.14, 0.12);
    this.playTone('triangle', 360, 190, 0.12, 0.035, 0.13);
  }

  public playShellInsert(): void {
    this.playReloadStage('shellInsert');
  }

  public playMagReload(): void {
    this.playReloadStage('magOut');
  }

  public playDryClick(): void {
    this.playNoiseBurst('bandpass', 3200, 2400, 3.8, 0.22, 0.025, 0.04);
    this.playTone('triangle', 720, 380, 0.09, 0.02);
  }

  /** Grounded metallic casing clink — NO pitch-sweeping UFO sound! */
  public playShellBounce(isShotgun: boolean): void {
    if (!this.ctx) return;
    if (isShotgun) {
      // Plastic/brass hull hollow tap
      this.playNoiseBurst('bandpass', 1050, 880, 2.6, 0.11, 0.028, 0.06);
      this.playNoiseBurst('lowpass', 420, 260, 1.0, 0.08, 0.024, 0.04);
    } else {
      // Micro metallic brass tap (fixed high resonance Q without frequency slide)
      const f = 4300 + Math.random() * 900;
      this.playNoiseBurst('bandpass', f, f, 9.5, 0.085, 0.026, 0.06);
      this.playNoiseBurst('highpass', 5200, 4800, 1.5, 0.045, 0.016, 0.03, 0.015);
    }
  }

  public playFootstep(surface: SurfaceType, sprint: boolean): void {
    const scale = sprint ? 1.0 : 0.68;
    const jitter = 0.85 + Math.random() * 0.3;
    switch (surface) {
      case 'asphalt':
        this.playNoiseBurst('bandpass', 880 * jitter, 290, 1.3, 0.18 * scale, 0.08, 0.12);
        this.playTone('sine', 78, 40, 0.09 * scale, 0.07);
        break;
      case 'tile':
        this.playNoiseBurst('bandpass', 1950 * jitter, 820, 1.9, 0.16 * scale, 0.06, 0.2);
        this.playTone('triangle', 195 * jitter, 88, 0.06 * scale, 0.045);
        break;
      case 'metal':
        this.playNoiseBurst('bandpass', 2250 * jitter, 980, 3.6, 0.2 * scale, 0.085, 0.24);
        this.playTone('triangle', 290 * jitter, 145, 0.06 * scale, 0.065);
        break;
      case 'dirt':
        // Wet muddy squelch + heavy boot thump
        this.playNoiseBurst('lowpass', 620 * jitter, 195, 1.1, 0.22 * scale, 0.095, 0.06);
        this.playNoiseBurst('bandpass', 1150 * jitter, 680, 2.2, 0.09 * scale, 0.05, 0.04, 0.02);
        this.playTone('sine', 64, 32, 0.1 * scale, 0.065);
        break;
      default:
        this.playNoiseBurst('bandpass', 1150 * jitter, 410, 1.5, 0.16 * scale, 0.075, 0.16);
        break;
    }
  }

  public playJump(): void {
    if (!this.ctx) return;
    this.playNoiseBurst('bandpass', 580, 290, 1.1, 0.14, 0.08, 0.08);
    this.playTone('sine', 85, 125, 0.08, 0.065);
  }

  public playLand(intensity: number, surface: SurfaceType): void {
    if (!this.ctx) return;
    const k = Math.max(0.2, Math.min(1, intensity));
    this.playTone('sine', 86, 30, 0.28 * k, 0.12, 0, 0.12);
    if (surface === 'metal') {
      this.playNoiseBurst('bandpass', 1650, 620, 2.8, 0.24 * k, 0.11, 0.24);
    } else if (surface === 'tile') {
      this.playNoiseBurst('bandpass', 1500, 580, 1.8, 0.2 * k, 0.09, 0.2);
    } else {
      this.playNoiseBurst('lowpass', 620, 165, 1.0, 0.28 * k, 0.1, 0.14);
    }
  }

  private lastImpactMs = 0;
  private lastFleshMs = 0;

  public playImpact(surface: SurfaceType): void {
    const now = performance.now();
    if (now - this.lastImpactMs < 48) return;
    this.lastImpactMs = now;
    if (surface === 'metal') {
      const f = 1850 + Math.random() * 900;
      this.playNoiseBurst('bandpass', f, f * 0.78, 5.0, 0.24, 0.11, 0.26);
      this.playNoiseBurst('highpass', 3200, 1800, 2.0, 0.18, 0.055, 0.18);
    } else if (surface === 'glass') {
      this.playNoiseBurst('highpass', 4200, 2400, 1.5, 0.34, 0.15, 0.3);
    } else if (surface === 'drywall' || surface === 'wood') {
      this.playNoiseBurst('bandpass', 880, 260, 1.2, 0.28, 0.1, 0.16);
    } else {
      this.playNoiseBurst('bandpass', 1350, 380, 1.4, 0.24, 0.085, 0.18);
    }
  }

  public playFleshHit(isHeadshot: boolean): void {
    const now = performance.now();
    if (!isHeadshot && now - this.lastFleshMs < 45) return;
    this.lastFleshMs = now;
    this.playNoiseBurst('lowpass', 680, 130, 1.0, 0.38, 0.095, 0.08);
    this.playTone('sine', isHeadshot ? 145 : 95, 38, isHeadshot ? 0.38 : 0.24, 0.095);
    if (isHeadshot) {
      // Crisp bone/skull crunch
      this.playNoiseBurst('bandpass', 2600, 1100, 2.2, 0.36, 0.07, 0.18);
    }
  }

  public playPlayerDamage(): void {
    this.playTone('sine', 92, 32, 0.65, 0.22);
    this.playNoiseBurst('lowpass', 720, 145, 1.0, 0.5, 0.16, 0.1);
  }

  public playKick(hitSomething: boolean): void {
    this.playNoiseBurst('lowpass', 460, 125, 1.1, 0.46, 0.14, 0.2);
    if (hitSomething) {
      this.playPunchTone('sine', 115, 30, 0.78, 0.22, 0, 0.38);
      this.playNoiseBurst('bandpass', 1050, 250, 1.0, 0.56, 0.22, 0.55);
    }
  }

  public playDoorOpen(): void {
    this.playNoiseBurst('lowpass', 380, 160, 1.6, 0.24, 0.28, 0.2);
    this.playNoiseBurst('bandpass', 820, 460, 3.6, 0.2, 0.22, 0.18, 0.03);
  }

  public playBreakerOn(): void {
    this.playNoiseBurst('bandpass', 1500, 400, 2.0, 0.58, 0.14, 0.45);
    this.playNoiseBurst('lowpass', 320, 95, 1.2, 0.45, 0.18, 0.3, 0.01);
    this.playTone('sine', 85, 170, 0.24, 0.65, 0.12, 0.25);
  }

  public playRadioStatic(): void {
    this.playNoiseBurst('bandpass', 1650, 1320, 2.4, 0.22, 0.85, 0.14);
    this.playNoiseBurst('bandpass', 2400, 2100, 4.0, 0.15, 0.04, 0.08, 0.02);
    this.playNoiseBurst('bandpass', 2200, 1900, 4.0, 0.15, 0.05, 0.08, 0.78);
  }

  /**
   * Formant-filtered guttural infected rasp — NO raw buzzing sawtooth oscillator!
   */
  private playZombieVocal(basePitch: number, duration: number, gain: number, gritty = true): void {
    if (!this.ctx || !this.noiseBuffer || !this.sfxGain || !this.reverbNode) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    // Two parallel vocal tract formants (throat F1 + rasp F2)
    const f1 = this.ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(basePitch * 2.2, now);
    f1.frequency.exponentialRampToValueAtTime(Math.max(120, basePitch * 1.45), now + duration);
    f1.Q.value = 5.5;

    const f2 = this.ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(basePitch * 5.8, now);
    f2.frequency.exponentialRampToValueAtTime(Math.max(360, basePitch * 3.6), now + duration);
    f2.Q.value = 4.2;

    const g1 = this.ctx.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(gain * 0.9, now + 0.045);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = this.ctx.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(gain * (gritty ? 0.55 : 0.35), now + 0.04);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.9);

    src.connect(f1);
    src.connect(f2);
    f1.connect(g1);
    f2.connect(g2);

    g1.connect(this.sfxGain);
    g2.connect(this.sfxGain);

    const rev = this.ctx.createGain();
    rev.gain.value = 0.35;
    g1.connect(rev);
    g2.connect(rev);
    rev.connect(this.reverbNode);

    src.start(now);
    src.stop(now + duration + 0.05);

    // Subtle breathy sub-chest weight (triangle, very gentle, never farting square/saw)
    this.playTone('triangle', basePitch * 0.85, Math.max(40, basePitch * 0.52), gain * 0.25, duration * 0.8, 0, 0.2);
  }

  public playEnemyAlert(kind: import('../levels/types').EnemyKind): void {
    if (kind.startsWith('boss_')) {
      this.playZombieVocal(72, 0.72, 0.75, true);
      this.playPunchTone('sine', 72, 28, 0.52, 0.65, 0, 0.45);
      return;
    }
    if (kind.startsWith('z_')) {
      const pitch =
        kind === 'z_runner'
          ? 245 + Math.random() * 45
          : kind === 'z_spitter'
          ? 210 + Math.random() * 35
          : kind === 'z_armored'
          ? 110 + Math.random() * 20
          : 145 + Math.random() * 30;
      this.playZombieVocal(pitch, 0.34 + Math.random() * 0.14, 0.42, true);
      return;
    }

    // Tactical radio squelch + crisp firearm rack cue for mercenaries
    this.playNoiseBurst('bandpass', 2200, 1450, 3.0, 0.14, 0.08, 0.22);
    if (kind === 'heavy') {
      this.playNoiseBurst('lowpass', 580, 220, 1.5, 0.3, 0.16, 0.25, 0.06);
    } else if (kind === 'breacher') {
      this.playNoiseBurst('bandpass', 1800, 1100, 3.4, 0.26, 0.08, 0.28, 0.09);
    } else {
      this.playNoiseBurst('bandpass', 2400, 1600, 2.8, 0.16, 0.06, 0.18, 0.03);
    }
  }

  public playCrystalMine(): void {
    this.playNoiseBurst('bandpass', 2400, 1300, 2.4, 0.34, 0.09, 0.26);
    this.playNoiseBurst('highpass', 3800, 2400, 3.2, 0.2, 0.07, 0.22, 0.03);
  }

  public playPickup(): void {
    this.playNoiseBurst('bandpass', 1800, 1100, 2.2, 0.22, 0.06, 0.1, 0);
    this.playTone('triangle', 320, 460, 0.12, 0.07, 0.01);
  }

  public playFlashlight(): void {
    this.playNoiseBurst('bandpass', 3200, 2300, 3.5, 0.2, 0.022, 0.04);
  }

  public playGateOpen(): void {
    this.playNoiseBurst('lowpass', 360, 130, 1.5, 0.34, 1.25, 0.4);
    this.playNoiseBurst('bandpass', 620, 320, 2.4, 0.22, 1.15, 0.35, 0.04);
  }

  public dispose(): void {
    try {
      this.rainSource?.stop();
      this.rainSourceLow?.stop();
      this.rainLfo?.stop();
      this.humOsc?.stop();
      void this.ctx?.close();
    } catch {
      // Ignore already closed contexts
    }
    this.unlocked = false;
  }
}
