import type { PlaySoundSettings, SkyPresetId, SoundAmbiencePreset } from '../types/scene';
import { DEFAULT_SOUND_SETTINGS } from './storage';

export type SoundSfxKind =
  | 'footstep'
  | 'jump'
  | 'land'
  | 'pickup_coin'
  | 'pickup_key'
  | 'pickup_gem'
  | 'pickup_custom'
  | 'checkpoint'
  | 'push'
  | 'score'
  | 'message'
  | 'door'
  | 'teleport'
  | 'win'
  | 'hurt'
  | 'gameover'
  | 'vehicle_mount'
  | 'vehicle_dismount'
  | 'gather_wood'
  | 'gather_stone'
  | 'gather_gold'
  | 'gather_food'
  | 'build_place'
  | 'build_error'
  | 'unit_order'
  | 'unit_train_start'
  | 'unit_ready';

export interface SoundSfxOptions {
  sprint?: boolean;
  surface?: 'solid' | 'water' | 'climb';
  inWater?: boolean;
  intensity?: number;
}

export interface AmbienceUpdateOptions {
  active: boolean;
  paused: boolean;
  skyPreset: SkyPresetId;
  submerged: boolean;
}

export const SOUND_AMBIENCE_OPTIONS: readonly {
  value: SoundAmbiencePreset;
  label: string;
}[] = [
  { value: 'auto', label: 'Automático (según cielo)' },
  { value: 'brisa', label: 'Brisa natural (aire y pájaros)' },
  { value: 'noche', label: 'Noche (viento suave y grillos)' },
  { value: 'caverna', label: 'Caverna / eco profundo' },
  { value: 'estudio', label: 'Estudio (ambiente sutil)' },
  { value: 'off', label: 'Sin sonido de fondo' },
];

function resolveEffectiveAmbience(
  preset: SoundAmbiencePreset,
  skyPreset: SkyPresetId
): Exclude<SoundAmbiencePreset, 'auto'> {
  if (preset !== 'auto') return preset;
  if (skyPreset === 'noche') return 'noche';
  if (skyPreset === 'estudio') return 'estudio';
  return 'brisa';
}

class PlaySoundEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private settings: PlaySoundSettings = { ...DEFAULT_SOUND_SETTINGS };
  private stepToggle = 0;

  // Active ambience nodes
  private ambActive = false;
  private ambPaused = false;
  private ambSkyPreset: SkyPresetId = 'dia';
  private ambSubmerged = false;
  private ambRunningMode: Exclude<SoundAmbiencePreset, 'auto' | 'off'> | null = null;

  private ambWindSrc: AudioBufferSourceNode | null = null;
  private ambWindFilter: BiquadFilterNode | null = null;
  private ambWindGain: GainNode | null = null;
  private ambLfoOsc: OscillatorNode | null = null;
  private ambLfoGain: GainNode | null = null;
  private ambPadOsc1: OscillatorNode | null = null;
  private ambPadOsc2: OscillatorNode | null = null;
  private ambPadGain: GainNode | null = null;
  private ambDetailTimer: number | null = null;

  public getSettings(): PlaySoundSettings {
    return { ...this.settings };
  }

  public setSettings(next: PlaySoundSettings): void {
    this.settings = { ...next };
    this.syncGains();
    if (this.ambActive) {
      this.syncAmbienceNodes();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctx) return null;
        const ctx = new Ctx();
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, ctx.currentTime);
        comp.knee.setValueAtTime(18, ctx.currentTime);
        comp.ratio.setValueAtTime(4, ctx.currentTime);
        comp.attack.setValueAtTime(0.005, ctx.currentTime);
        comp.release.setValueAtTime(0.15, ctx.currentTime);

        const master = ctx.createGain();
        const sfx = ctx.createGain();
        const ambFilter = ctx.createBiquadFilter();
        ambFilter.type = 'lowpass';
        ambFilter.frequency.setValueAtTime(16000, ctx.currentTime);
        ambFilter.Q.setValueAtTime(0.7, ctx.currentTime);
        const amb = ctx.createGain();

        sfx.connect(master);
        amb.connect(ambFilter);
        ambFilter.connect(master);
        master.connect(comp);
        comp.connect(ctx.destination);

        this.ctx = ctx;
        this.compressor = comp;
        this.masterGain = master;
        this.sfxGain = sfx;
        this.ambienceGain = amb;
        this.ambienceFilter = ambFilter;
        this.noiseBuffer = this.createPinkNoiseBuffer(ctx, 3.0);
        this.syncGains();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buf.getChannelData(0);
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
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, pink));
    }
    // Crossfade first/last 2048 samples for completely seamless loop
    const fade = Math.min(2048, Math.floor(length / 8));
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[i] = data[i] * t + data[length - fade + i] * (1 - t);
    }
    return buf;
  }

  private syncGains(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const masterVal = this.settings.enabled ? this.settings.masterVolume : 0;
    this.masterGain.gain.setTargetAtTime(masterVal, now, 0.03);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume, now, 0.03);
    const ambTarget =
      this.ambActive &&
      !this.ambPaused &&
      this.settings.enabled &&
      this.settings.ambiencePreset !== 'off'
        ? this.settings.ambienceVolume
        : 0;
    this.ambienceGain.gain.setTargetAtTime(ambTarget, now, 0.18);
  }

  public unlock(): void {
    if (!this.settings.enabled) return;
    this.ensureContext();
  }

  public startAmbience(skyPreset: SkyPresetId, submerged = false): void {
    this.ambActive = true;
    this.ambPaused = false;
    this.ambSkyPreset = skyPreset;
    this.ambSubmerged = submerged;
    if (!this.settings.enabled || this.settings.ambiencePreset === 'off') return;
    this.ensureContext();
    this.syncAmbienceNodes();
  }

  public updateAmbience(opts: AmbienceUpdateOptions): void {
    this.ambActive = opts.active;
    this.ambPaused = opts.paused;
    this.ambSkyPreset = opts.skyPreset;
    this.ambSubmerged = opts.submerged;
    if (!opts.active) {
      this.stopAmbience();
      return;
    }
    if (!this.settings.enabled || this.settings.ambiencePreset === 'off') {
      this.syncGains();
      return;
    }
    this.syncAmbienceNodes();
  }

  public stopAmbience(immediate = false): void {
    this.ambActive = false;
    this.ambPaused = false;
    this.clearDetailTimer();
    if (!this.ctx) {
      this.teardownAmbienceNodes();
      return;
    }
    if (this.ambienceGain) {
      const now = this.ctx.currentTime;
      if (immediate) {
        this.ambienceGain.gain.setValueAtTime(0, now);
      } else {
        this.ambienceGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }
    if (immediate) {
      this.teardownAmbienceNodes();
    } else {
      const modeSnapshot = this.ambRunningMode;
      window.setTimeout(() => {
        if (!this.ambActive && this.ambRunningMode === modeSnapshot) {
          this.teardownAmbienceNodes();
        }
      }, 260);
    }
  }

  private clearDetailTimer(): void {
    if (this.ambDetailTimer !== null) {
      window.clearTimeout(this.ambDetailTimer);
      this.ambDetailTimer = null;
    }
  }

  private teardownAmbienceNodes(): void {
    this.clearDetailTimer();
    const stopNode = (n: { stop: () => void; disconnect: () => void } | null) => {
      if (!n) return;
      try {
        n.stop();
      } catch {
        // ignore
      }
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    };
    const discNode = (n: { disconnect: () => void } | null) => {
      if (!n) return;
      try {
        n.disconnect();
      } catch {
        // ignore
      }
    };
    stopNode(this.ambWindSrc);
    stopNode(this.ambLfoOsc);
    stopNode(this.ambPadOsc1);
    stopNode(this.ambPadOsc2);
    discNode(this.ambWindFilter);
    discNode(this.ambWindGain);
    discNode(this.ambLfoGain);
    discNode(this.ambPadGain);

    this.ambWindSrc = null;
    this.ambWindFilter = null;
    this.ambWindGain = null;
    this.ambLfoOsc = null;
    this.ambLfoGain = null;
    this.ambPadOsc1 = null;
    this.ambPadOsc2 = null;
    this.ambPadGain = null;
    this.ambRunningMode = null;
  }

  private syncAmbienceNodes(): void {
    if (!this.ambActive) return;
    const effective = resolveEffectiveAmbience(
      this.settings.ambiencePreset,
      this.ambSkyPreset
    );
    if (effective === 'off' || !this.settings.enabled) {
      this.syncGains();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.ambienceGain || !this.ambienceFilter || !this.noiseBuffer) {
      return;
    }

    const now = ctx.currentTime;
    // Underwater lowpass filter smoothing
    const cutoff = this.ambSubmerged ? 320 : 16000;
    this.ambienceFilter.frequency.setTargetAtTime(cutoff, now, 0.14);

    if (this.ambRunningMode !== effective || !this.ambWindSrc) {
      this.teardownAmbienceNodes();
      this.ambRunningMode = effective;

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      const windGain = ctx.createGain();

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';

      const padOsc1 = ctx.createOscillator();
      const padOsc2 = ctx.createOscillator();
      const padGain = ctx.createGain();

      if (effective === 'brisa') {
        windFilter.type = 'bandpass';
        windFilter.frequency.setValueAtTime(520, now);
        windFilter.Q.setValueAtTime(0.85, now);
        windGain.gain.setValueAtTime(0.08, now);
        lfo.frequency.setValueAtTime(0.11, now);
        lfoGain.gain.setValueAtTime(220, now);

        padOsc1.type = 'sine';
        padOsc2.type = 'sine';
        padOsc1.frequency.setValueAtTime(174.61, now); // F3
        padOsc2.frequency.setValueAtTime(261.63, now); // C4
        padGain.gain.setValueAtTime(0.012, now);
      } else if (effective === 'noche') {
        windFilter.type = 'lowpass';
        windFilter.frequency.setValueAtTime(340, now);
        windFilter.Q.setValueAtTime(0.7, now);
        windGain.gain.setValueAtTime(0.075, now);
        lfo.frequency.setValueAtTime(0.08, now);
        lfoGain.gain.setValueAtTime(120, now);

        padOsc1.type = 'sine';
        padOsc2.type = 'sine';
        padOsc1.frequency.setValueAtTime(130.81, now); // C3
        padOsc2.frequency.setValueAtTime(196.0, now); // G3
        padGain.gain.setValueAtTime(0.014, now);
      } else if (effective === 'caverna') {
        windFilter.type = 'lowpass';
        windFilter.frequency.setValueAtTime(210, now);
        windFilter.Q.setValueAtTime(1.6, now);
        windGain.gain.setValueAtTime(0.11, now);
        lfo.frequency.setValueAtTime(0.06, now);
        lfoGain.gain.setValueAtTime(95, now);

        padOsc1.type = 'triangle';
        padOsc2.type = 'sine';
        padOsc1.frequency.setValueAtTime(98.0, now); // G2
        padOsc2.frequency.setValueAtTime(146.83, now); // D3
        padGain.gain.setValueAtTime(0.016, now);
      } else {
        // estudio
        windFilter.type = 'lowpass';
        windFilter.frequency.setValueAtTime(260, now);
        windFilter.Q.setValueAtTime(0.6, now);
        windGain.gain.setValueAtTime(0.04, now);
        lfo.frequency.setValueAtTime(0.07, now);
        lfoGain.gain.setValueAtTime(60, now);

        padOsc1.type = 'sine';
        padOsc2.type = 'sine';
        padOsc1.frequency.setValueAtTime(220.0, now); // A3
        padOsc2.frequency.setValueAtTime(329.63, now); // E4
        padGain.gain.setValueAtTime(0.01, now);
      }

      lfo.connect(lfoGain);
      lfoGain.connect(windFilter.frequency);
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.ambienceGain);

      padOsc1.connect(padGain);
      padOsc2.connect(padGain);
      padGain.connect(this.ambienceGain);

      windSrc.start(now);
      lfo.start(now);
      padOsc1.start(now);
      padOsc2.start(now);

      this.ambWindSrc = windSrc;
      this.ambWindFilter = windFilter;
      this.ambWindGain = windGain;
      this.ambLfoOsc = lfo;
      this.ambLfoGain = lfoGain;
      this.ambPadOsc1 = padOsc1;
      this.ambPadOsc2 = padOsc2;
      this.ambPadGain = padGain;

      this.scheduleAmbienceDetail();
    }

    this.syncGains();
  }

  private scheduleAmbienceDetail(): void {
    this.clearDetailTimer();
    if (!this.ambActive || !this.ambRunningMode) return;
    const delayMs =
      this.ambRunningMode === 'noche'
        ? 2200 + Math.random() * 2600
        : this.ambRunningMode === 'brisa'
        ? 3000 + Math.random() * 4200
        : 3600 + Math.random() * 4400;

    this.ambDetailTimer = window.setTimeout(() => {
      if (!this.ambActive) return;
      if (
        !this.ambPaused &&
        !this.ambSubmerged &&
        this.settings.enabled &&
        this.settings.ambienceVolume > 0.02
      ) {
        this.playAmbienceMicroDetail(this.ambRunningMode);
      }
      this.scheduleAmbienceDetail();
    }, delayMs);
  }

  private playAmbienceMicroDetail(
    mode: Exclude<SoundAmbiencePreset, 'auto' | 'off'> | null
  ): void {
    if (!mode || !this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    try {
      if (mode === 'noche') {
        // Soft distant cricket chirp (3 short quiet high-pitched pulses)
        const baseFreq = 4150 + Math.random() * 280;
        for (let i = 0; i < 3; i++) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(baseFreq, now + i * 0.055);
          g.gain.setValueAtTime(0.0001, now + i * 0.055);
          g.gain.linearRampToValueAtTime(0.012, now + i * 0.055 + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.055 + 0.038);
          osc.connect(g);
          g.connect(this.ambienceGain);
          osc.start(now + i * 0.055);
          osc.stop(now + i * 0.055 + 0.045);
        }
      } else if (mode === 'brisa') {
        // Gentle airy bird-like whistle interval
        const f1 = 1560 + Math.random() * 420;
        const f2 = f1 * (1.15 + Math.random() * 0.14);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(f2, now + 0.09);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.011, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(g);
        g.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (mode === 'caverna') {
        // Subtle distant water drip
        const f = 780 + Math.random() * 340;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.065);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.016, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        osc.connect(g);
        g.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.13);
      }
    } catch {
      // ignore
    }
  }

  public playSfx(kind: SoundSfxKind, opts: SoundSfxOptions = {}): void {
    if (!this.settings.enabled || this.settings.masterVolume <= 0.005 || this.settings.sfxVolume <= 0.005) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const dest = this.sfxGain;

    const playTone = (
      freqStart: number,
      freqEnd: number | null,
      startOffset: number,
      dur: number,
      type: OscillatorType,
      peakGain: number
    ) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + startOffset);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, freqEnd),
          now + startOffset + dur
        );
      }
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.linearRampToValueAtTime(peakGain, now + startOffset + Math.min(0.014, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    const playNoiseBurst = (
      startOffset: number,
      dur: number,
      filterType: BiquadFilterType,
      freq: number,
      q: number,
      peakGain: number
    ) => {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(freq, now + startOffset);
      filter.Q.setValueAtTime(q, now + startOffset);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.linearRampToValueAtTime(peakGain, now + startOffset + Math.min(0.012, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(dest);
      const offset = Math.random() * 1.5;
      src.start(now + startOffset, offset, dur + 0.03);
    };

    try {
      switch (kind) {
        case 'footstep': {
          this.stepToggle = (this.stepToggle + 1) & 1;
          const pitchJitter = (this.stepToggle ? 1.04 : 0.96) * (0.94 + Math.random() * 0.12);
          const sprintBoost = opts.sprint ? 1.18 : 1.0;
          if (opts.surface === 'water') {
            playNoiseBurst(0, 0.11, 'bandpass', 780 * pitchJitter, 1.3, 0.14 * sprintBoost);
            playTone(260 * pitchJitter, 150, 0, 0.075, 'sine', 0.04);
          } else if (opts.surface === 'climb') {
            playTone(270 * pitchJitter, 145, 0, 0.055, 'triangle', 0.075);
            playNoiseBurst(0, 0.035, 'bandpass', 900 * pitchJitter, 2.0, 0.08);
          } else {
            // Solid floor step: soft thump + crisp sole tap
            playTone(105 * pitchJitter, 48, 0, 0.055, 'sine', 0.095 * sprintBoost);
            playNoiseBurst(0, 0.048, 'bandpass', 620 * pitchJitter, 1.4, 0.11 * sprintBoost);
          }
          break;
        }
        case 'jump': {
          if (opts.inWater) {
            playNoiseBurst(0, 0.13, 'bandpass', 680, 1.2, 0.13);
            playTone(230, 390, 0, 0.1, 'sine', 0.055);
          } else {
            playTone(175, 420, 0, 0.12, 'sine', 0.09);
            playNoiseBurst(0, 0.07, 'highpass', 950, 0.7, 0.05);
          }
          break;
        }
        case 'land': {
          const intensity = Math.max(0.25, Math.min(1.0, opts.intensity ?? 0.6));
          if (opts.inWater) {
            playNoiseBurst(0, 0.24, 'bandpass', 580, 0.95, 0.22 * intensity);
            playTone(210, 110, 0, 0.14, 'sine', 0.06 * intensity);
          } else {
            playTone(115, 42, 0, 0.09, 'sine', 0.14 * intensity);
            playNoiseBurst(0, 0.08, 'lowpass', 560, 0.8, 0.16 * intensity);
          }
          break;
        }
        case 'pickup_coin': {
          playTone(987.77, null, 0, 0.08, 'sine', 0.09); // B5
          playTone(1318.51, null, 0.06, 0.18, 'sine', 0.095); // E6
          playTone(1975.53, null, 0.06, 0.14, 'triangle', 0.025);
          break;
        }
        case 'pickup_key': {
          playTone(587.33, null, 0, 0.08, 'triangle', 0.085); // D5
          playTone(739.99, null, 0.055, 0.08, 'triangle', 0.085); // F#5
          playTone(880.0, null, 0.11, 0.09, 'triangle', 0.09); // A5
          playTone(1174.66, null, 0.165, 0.22, 'sine', 0.095); // D6
          break;
        }
        case 'pickup_gem': {
          playTone(783.99, null, 0, 0.08, 'sine', 0.08); // G5
          playTone(987.77, null, 0.05, 0.08, 'sine', 0.085); // B5
          playTone(1174.66, null, 0.1, 0.1, 'sine', 0.09); // D6
          playTone(1567.98, null, 0.15, 0.2, 'sine', 0.085); // G6
          break;
        }
        case 'pickup_custom': {
          playTone(523.25, null, 0, 0.09, 'sine', 0.085); // C5
          playTone(783.99, null, 0.07, 0.16, 'sine', 0.09); // G5
          break;
        }
        case 'checkpoint': {
          playTone(523.25, null, 0, 0.1, 'triangle', 0.07);
          playTone(659.25, null, 0.07, 0.12, 'triangle', 0.075);
          playTone(783.99, null, 0.14, 0.22, 'sine', 0.08);
          break;
        }
        case 'push': {
          playTone(125, 62, 0, 0.11, 'triangle', 0.095);
          playNoiseBurst(0, 0.09, 'lowpass', 420, 0.9, 0.12);
          break;
        }
        case 'score': {
          playTone(659.25, null, 0, 0.09, 'sine', 0.085);
          playTone(880, null, 0.07, 0.15, 'sine', 0.085);
          break;
        }
        case 'door': {
          playTone(220, null, 0, 0.12, 'triangle', 0.08);
          playTone(293.66, null, 0.08, 0.17, 'triangle', 0.075);
          break;
        }
        case 'teleport': {
          playTone(440, null, 0, 0.08, 'sine', 0.075);
          playTone(660, null, 0.05, 0.08, 'sine', 0.075);
          playTone(990, null, 0.1, 0.16, 'sine', 0.07);
          break;
        }
        case 'win': {
          playTone(523.25, null, 0, 0.1, 'triangle', 0.085);
          playTone(659.25, null, 0.09, 0.1, 'triangle', 0.085);
          playTone(783.99, null, 0.18, 0.18, 'triangle', 0.09);
          playTone(1046.5, null, 0.28, 0.26, 'sine', 0.085);
          break;
        }
        case 'hurt': {
          playTone(196, 130, 0, 0.15, 'sawtooth', 0.065);
          playTone(146.83, 100, 0.08, 0.17, 'sawtooth', 0.06);
          break;
        }
        case 'gameover': {
          playTone(293.66, null, 0, 0.14, 'triangle', 0.08);
          playTone(246.94, null, 0.13, 0.14, 'triangle', 0.075);
          playTone(196.0, 146.83, 0.26, 0.3, 'sawtooth', 0.055);
          break;
        }
        case 'vehicle_mount': {
          playTone(185, 310, 0, 0.11, 'triangle', 0.085);
          playNoiseBurst(0.05, 0.06, 'bandpass', 720, 1.5, 0.09);
          playTone(260, 390, 0.1, 0.12, 'sine', 0.065);
          break;
        }
        case 'vehicle_dismount': {
          playTone(280, 145, 0, 0.11, 'triangle', 0.08);
          playNoiseBurst(0.04, 0.055, 'lowpass', 540, 1.0, 0.085);
          break;
        }
        case 'gather_wood': {
          playTone(165, 92, 0, 0.085, 'triangle', 0.11);
          playNoiseBurst(0, 0.05, 'bandpass', 620, 1.8, 0.1);
          break;
        }
        case 'gather_stone': {
          playTone(1040, 740, 0, 0.055, 'square', 0.05);
          playNoiseBurst(0, 0.045, 'highpass', 1800, 1.6, 0.09);
          break;
        }
        case 'gather_gold': {
          playTone(1174.66, null, 0, 0.08, 'sine', 0.075);
          playTone(1567.98, null, 0.045, 0.14, 'sine', 0.08);
          break;
        }
        case 'gather_food': {
          playNoiseBurst(0, 0.06, 'bandpass', 1450, 1.4, 0.08);
          playTone(440, 587, 0.02, 0.07, 'sine', 0.055);
          break;
        }
        case 'build_place': {
          playTone(190, 96, 0, 0.12, 'triangle', 0.12);
          playNoiseBurst(0, 0.09, 'lowpass', 520, 1.2, 0.12);
          playTone(392, null, 0.08, 0.1, 'triangle', 0.065);
          playTone(523.25, null, 0.15, 0.14, 'sine', 0.07);
          break;
        }
        case 'build_error': {
          playTone(185, 135, 0, 0.1, 'sawtooth', 0.055);
          break;
        }
        case 'unit_order': {
          playTone(440, 587.33, 0, 0.075, 'triangle', 0.07);
          break;
        }
        case 'unit_train_start': {
          playTone(329.63, null, 0, 0.07, 'triangle', 0.065);
          playTone(440, null, 0.06, 0.1, 'sine', 0.065);
          break;
        }
        case 'unit_ready': {
          playTone(523.25, null, 0, 0.09, 'triangle', 0.075);
          playTone(659.25, null, 0.08, 0.09, 'triangle', 0.075);
          playTone(783.99, null, 0.16, 0.18, 'sine', 0.085);
          break;
        }
        case 'message':
        default: {
          playTone(523.25, null, 0, 0.12, 'sine', 0.065);
          break;
        }
      }
    } catch {
      // Ignore Web Audio errors in restricted headless environments
    }
  }
}

export const soundEngine = new PlaySoundEngine();
