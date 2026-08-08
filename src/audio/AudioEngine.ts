import { midiToFrequency } from '../types/note';

export type InstrumentId =
  | 'acoustic_piano'
  | 'bright_piano'
  | 'electric_piano'
  | 'rhodes'
  | 'organ'
  | 'harpsichord'
  | 'synth_pad'
  | 'strings'
  | 'nylon_guitar'
  | 'steel_guitar'
  | 'bass'
  | 'choir'
  | 'vibraphone'
  | 'music_box';

export interface InstrumentInfo {
  id: InstrumentId;
  name: string;
}

export const INSTRUMENT_LIST: InstrumentInfo[] = [
  { id: 'acoustic_piano', name: 'Acoustic Piano' },
  { id: 'bright_piano', name: 'Bright Piano' },
  { id: 'electric_piano', name: 'Electric Piano' },
  { id: 'rhodes', name: 'Rhodes' },
  { id: 'organ', name: 'Organ' },
  { id: 'harpsichord', name: 'Harpsichord' },
  { id: 'synth_pad', name: 'Synth Pad' },
  { id: 'strings', name: 'Strings' },
  { id: 'nylon_guitar', name: 'Nylon Guitar' },
  { id: 'steel_guitar', name: 'Steel Guitar' },
  { id: 'bass', name: 'Bass' },
  { id: 'choir', name: 'Choir' },
  { id: 'vibraphone', name: 'Vibraphone' },
  { id: 'music_box', name: 'Music Box' },
];

const INSTRUMENT_STORAGE_KEY = 'chord-launcher-instrument';

type ActiveSoundHandle = {
  stop: (ctx: AudioContext) => void;
};

export class AudioEngine {
  private context: AudioContext | null = null;
  private activeNotes = new Map<number, ActiveSoundHandle>();
  private currentInstrument: InstrumentId = 'acoustic_piano';

  constructor() {
    try {
      const stored = localStorage.getItem(INSTRUMENT_STORAGE_KEY) as InstrumentId | null;
      if (stored && INSTRUMENT_LIST.some((inst) => inst.id === stored)) {
        this.currentInstrument = stored;
      }
    } catch {
      // ignore
    }
  }

  getInstrument(): InstrumentId {
    return this.currentInstrument;
  }

  setInstrument(id: InstrumentId): void {
    if (INSTRUMENT_LIST.some((inst) => inst.id === id)) {
      this.currentInstrument = id;
      try {
        localStorage.setItem(INSTRUMENT_STORAGE_KEY, id);
      } catch {
        // ignore
      }
    }
  }

  async ensureContext(): Promise<AudioContext> {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
    return this.context;
  }

  async playNote(note: number, instrumentId?: InstrumentId): Promise<void> {
    const ctx = await this.ensureContext();
    if (this.activeNotes.has(note)) {
      // Stop existing note if playing
      await this.stopNote(note);
    }

    const inst = instrumentId || this.currentInstrument;
    const freq = midiToFrequency(note);
    const now = ctx.currentTime;

    const handle = this.createSoundForInstrument(ctx, inst, freq, now);
    this.activeNotes.set(note, handle);
  }

  async stopNote(note: number): Promise<void> {
    const handle = this.activeNotes.get(note);
    if (!handle || !this.context) return;

    handle.stop(this.context);
    this.activeNotes.delete(note);
  }

  async playChord(notes: number[], instrumentId?: InstrumentId): Promise<void> {
    await Promise.all(notes.map((note) => this.playNote(note, instrumentId)));
  }

  async stopChord(notes: number[]): Promise<void> {
    await Promise.all(notes.map((note) => this.stopNote(note)));
  }

  async stopAll(): Promise<void> {
    const notes = [...this.activeNotes.keys()];
    await this.stopChord(notes);
  }

  private createSoundForInstrument(
    ctx: AudioContext,
    inst: InstrumentId,
    freq: number,
    now: number,
  ): ActiveSoundHandle {
    switch (inst) {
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
      case 'acoustic_piano':
      default:
        return this.synthAcousticPiano(ctx, freq, now);
    }
  }

  // 1. Acoustic Piano
  private synthAcousticPiano(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now); // 2nd harmonic

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(800, now + 0.4);

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.3, now + 0.005);
    masterGain.gain.exponentialRampToValueAtTime(0.12, now + 0.3);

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

  // 2. Bright Piano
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

  // 3. Electric Piano (FM Tines)
  private synthElectricPiano(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const masterGain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(freq, now);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2, now); // FM ratio 2:1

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

  // 4. Rhodes (Soft Warm Bell)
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

  // 5. Organ (Hammond Drawbars)
  private synthOrgan(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const drawbars = [0.5, 1, 2, 3, 4];
    const gains = [0.15, 0.25, 0.18, 0.12, 0.08];

    const oscs: OscillatorNode[] = [];
    const masterGain = ctx.createGain();

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.25, now + 0.003); // Instant attack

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
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.03); // Fast organ release
        oscs.forEach((o) => o.stop(stopTime + 0.04));
      },
    };
  }

  // 6. Harpsichord (Plucked String)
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

  // 7. Synth Pad (Lush Filter Sweep)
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
    masterGain.gain.linearRampToValueAtTime(0.2, now + 0.25); // Soft pad attack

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
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.4); // Long pad release
        osc1.stop(stopTime + 0.42);
        osc2.stop(stopTime + 0.42);
      },
    };
  }

  // 8. Strings Ensemble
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
    osc3.frequency.setValueAtTime(freq * 0.5, now); // Sub octave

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

  // 9. Nylon Guitar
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

  // 10. Steel Guitar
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

  // 11. Bass
  private synthBass(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    // Deep punchy bass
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

  // 12. Choir (Vocal Formants)
  private synthChoir(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc = ctx.createOscillator();
    const form1 = ctx.createBiquadFilter();
    const form2 = ctx.createBiquadFilter();
    const masterGain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    // Formant 1: ~700 Hz ("Ah")
    form1.type = 'bandpass';
    form1.frequency.setValueAtTime(700, now);
    form1.Q.value = 3.5;

    // Formant 2: ~1220 Hz
    form2.type = 'bandpass';
    form2.frequency.setValueAtTime(1220, now);
    form2.Q.value = 3.5;

    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.25, now + 0.15); // Soft choir attack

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
        masterGain.gain.linearRampToValueAtTime(0, stopTime + 0.3); // Smooth choir release
        osc.stop(stopTime + 0.32);
      },
    };
  }

  // 13. Vibraphone (Pure Metal Bar with Tremolo)
  private synthVibraphone(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Inharmonic metallic overtone (3.93x)
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 3.93, now);

    // Tremolo LFO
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

  // 14. Music Box (Pure High Metal Tines)
  private synthMusicBox(ctx: AudioContext, freq: number, now: number): ActiveSoundHandle {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const masterGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.76, now); // Metallic overtone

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

export const audioEngine = new AudioEngine();
