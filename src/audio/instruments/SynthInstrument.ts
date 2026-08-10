import { midiToFrequency } from '../../types/note';
import { Instrument, InstrumentId, InstrumentStatus } from '../types';

type ActiveSoundHandle = {
  stop: (ctx: AudioContext) => void;
};

export class SynthInstrument implements Instrument {
  readonly id: InstrumentId;
  readonly name: string;
  readonly isLoaded = true;
  readonly loadError = null;

  private context: AudioContext | null = null;
  private activeSounds = new Map<number, ActiveSoundHandle>();

  constructor(id: InstrumentId, name: string) {
    this.id = id;
    this.name = name;
  }

  onStatusChange(callback: (status: InstrumentStatus) => void): void {
    callback({ isLoaded: true, loadError: null });
  }

  async init(context?: AudioContext): Promise<void> {
    if (context) {
      this.context = context;
    }
  }

  triggerAttack(midi: number): void {
    if (!this.context) return;
    if (this.activeSounds.has(midi)) {
      this.triggerRelease(midi);
    }
    const freq = midiToFrequency(midi);
    const now = this.context.currentTime;
    const handle = this.createSound(this.context, freq, now);
    this.activeSounds.set(midi, handle);
  }

  triggerRelease(midi: number): void {
    const handle = this.activeSounds.get(midi);
    if (handle && this.context) {
      handle.stop(this.context);
      this.activeSounds.delete(midi);
    }
  }

  stopAll(): void {
    if (!this.context) return;
    for (const [, handle] of this.activeSounds.entries()) {
      handle.stop(this.context);
    }
    this.activeSounds.clear();
  }

  private createSound(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    switch (this.id) {
      case 'bright_piano':
        return this.synthBrightPiano(ctx, freq, now);
      case 'electric_piano':
        return this.synthElectricPiano(ctx, freq, now);
      case 'rhodes':
        return this.synthRhodes(ctx, freq, now);
      case 'organ':
        return this.synthOrgan(ctx, freq, now);
      case 'harpsichord':
        return this.synthHarpsichord(ctx, freq, now);
      case 'synth_pad':
        return this.synthPad(ctx, freq, now);
      case 'strings':
        return this.synthStrings(ctx, freq, now);
      case 'nylon_guitar':
        return this.synthNylonGuitar(ctx, freq, now);
      case 'steel_guitar':
        return this.synthSteelGuitar(ctx, freq, now);
      case 'bass':
        return this.synthBass(ctx, freq, now);
      case 'choir':
        return this.synthChoir(ctx, freq, now);
      case 'vibraphone':
        return this.synthVibraphone(ctx, freq, now);
      case 'music_box':
        return this.synthMusicBox(ctx, freq, now);
      default:
        return this.synthBrightPiano(ctx, freq, now);
    }
  }

  // 1. Bright Piano
  private synthBrightPiano(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(5500, now);
    filter.frequency.exponentialRampToValueAtTime(1500, now + 0.5);

    const gain1 = ctx.createGain();
    const gain2 = ctx.createGain();
    gain1.gain.value = 0.2;
    gain2.gain.value = 0.1;

    osc1.connect(gain1);
    osc2.connect(gain2);
    gain1.connect(filter);
    gain2.connect(filter);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.3, now + 0.003);
    masterGain.gain.exponentialRampToValueAtTime(0.15, now + 0.35);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.07);
        osc1.stop(stopTime + 0.08);
        osc2.stop(stopTime + 0.08);
      },
    };
  }

  // 2. Electric Piano
  private synthElectricPiano(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const masterGain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2, now);

    modGain.gain.setValueAtTime(freq * 1.5, now);
    modGain.gain.exponentialRampToValueAtTime(1, now + 0.3);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.3, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.12, now + 0.4);

    carrier.connect(masterGain);
    masterGain.connect(ctx.destination);

    carrier.start(now);
    modulator.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.1);
        carrier.stop(stopTime + 0.12);
        modulator.stop(stopTime + 0.12);
      },
    };
  }

  // 3. Rhodes
  private synthRhodes(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq, now);

    modGain.gain.setValueAtTime(freq * 0.8, now);
    modGain.gain.exponentialRampToValueAtTime(0.1, now + 0.25);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.35, now + 0.008);
    masterGain.gain.exponentialRampToValueAtTime(0.15, now + 0.5);

    carrier.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    carrier.start(now);
    modulator.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.15);
        carrier.stop(stopTime + 0.18);
        modulator.stop(stopTime + 0.18);
      },
    };
  }

  // 4. Organ
  private synthOrgan(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const drawbars = [0.5, 1, 2, 3, 4];
    const gains = [0.15, 0.25, 0.18, 0.12, 0.08];

    const oscs: OscillatorNode[] = [];
    const masterGain = ctx.createGain();

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.25, now + 0.003);

    drawbars.forEach((mult, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, now);
      g.gain.value = gains[i];
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      oscs.push(osc);
    });

    masterGain.connect(ctx.destination);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.03);
        oscs.forEach((o) => o.stop(stopTime + 0.04));
      },
    };
  }

  // 5. Harpsichord
  private synthHarpsichord(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(freq * 1.002, now);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3200, now);
    filter.Q.value = 1.2;

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.3, now + 0.001);
    masterGain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.2;
    g2.gain.value = 0.15;

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.04);
        osc1.stop(stopTime + 0.05);
        osc2.stop(stopTime + 0.05);
      },
    };
  }

  // 6. Synth Pad
  private synthPad(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.997, now);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.003, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(350, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.5);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.2, now + 0.25);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.4);
        osc1.stop(stopTime + 0.42);
        osc2.stop(stopTime + 0.42);
      },
    };
  }

  // 7. Strings
  private synthStrings(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq * 1.004, now);

    osc3.type = 'triangle';
    osc3.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.18, now + 0.12);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const g3 = ctx.createGain();
    g1.gain.value = 0.12;
    g2.gain.value = 0.12;
    g3.gain.value = 0.08;

    osc1.connect(g1);
    osc2.connect(g2);
    osc3.connect(g3);
    g1.connect(filter);
    g2.connect(filter);
    g3.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.25);
        osc1.stop(stopTime + 0.28);
        osc2.stop(stopTime + 0.28);
        osc3.stop(stopTime + 0.28);
      },
    };
  }

  // 8. Nylon Guitar
  private synthNylonGuitar(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(450, now + 0.3);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.35, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.05, now + 0.35);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.08);
        osc1.stop(stopTime + 0.1);
        osc2.stop(stopTime + 0.1);
      },
    };
  }

  // 9. Steel Guitar
  private synthSteelGuitar(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + 0.4);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.35, now + 0.003);
    masterGain.gain.exponentialRampToValueAtTime(0.08, now + 0.45);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.09);
        osc1.stop(stopTime + 0.1);
        osc2.stop(stopTime + 0.1);
      },
    };
  }

  // 10. Bass
  private synthBass(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'square';
    osc2.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(250, now + 0.2);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.4, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.18, now + 0.3);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.3;
    g2.gain.value = 0.15;

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(filter);
    g2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.08);
        osc1.stop(stopTime + 0.1);
        osc2.stop(stopTime + 0.1);
      },
    };
  }

  // 11. Choir
  private synthChoir(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc = ctx.createOscillator();
    const form1 = ctx.createBiquadFilter();
    const form2 = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    form1.type = 'bandpass';
    form1.frequency.setValueAtTime(700, now);
    form1.Q.value = 3.5;

    form2.type = 'bandpass';
    form2.frequency.setValueAtTime(1220, now);
    form2.Q.value = 3.5;

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.25, now + 0.15);

    osc.connect(form1);
    osc.connect(form2);
    form1.connect(masterGain);
    form2.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.3);
        osc.stop(stopTime + 0.32);
      },
    };
  }

  // 12. Vibraphone
  private synthVibraphone(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3.93, now);

    lfo.frequency.setValueAtTime(5.5, now);
    lfoGain.gain.setValueAtTime(0.04, now);
    lfo.connect(lfoGain.gain);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.3;
    g2.gain.value = 0.05;

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.3, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.1, now + 0.6);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(masterGain);
    g2.connect(masterGain);
    lfoGain.connect(masterGain.gain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    lfo.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.2);
        osc1.stop(stopTime + 0.22);
        osc2.stop(stopTime + 0.22);
        lfo.stop(stopTime + 0.22);
      },
    };
  }

  // 13. Music Box
  private synthMusicBox(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.76, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.35;
    g2.gain.value = 0.08;

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.35, now + 0.002);
    masterGain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(masterGain);
    g2.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    return {
      stop: (c) => {
        const stopTime = c.currentTime;
        masterGain.gain.cancelScheduledValues(stopTime);
        masterGain.gain.setValueAtTime(masterGain.gain.value, stopTime);
        masterGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.1);
        osc1.stop(stopTime + 0.12);
        osc2.stop(stopTime + 0.12);
      },
    };
  }
}
