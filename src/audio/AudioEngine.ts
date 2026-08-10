import * as Tone from 'tone';
import { Instrument, InstrumentId, INSTRUMENT_LIST, InstrumentInfo, InstrumentStatus } from './types';
import { SampledPiano } from './instruments/SampledPiano';
import { SynthInstrument } from './instruments/SynthInstrument';

export type { InstrumentId, InstrumentInfo, InstrumentStatus };
export { INSTRUMENT_LIST };

const INSTRUMENT_STORAGE_KEY = 'chord-launcher-instrument';

export class AudioEngine {
  private context: AudioContext | null = null;
  private currentInstrumentId: InstrumentId = 'acoustic_piano';
  private instruments = new Map<InstrumentId, Instrument>();
  private activeNoteRefCount = new Map<number, number>();
  private statusListeners = new Set<(status: InstrumentStatus) => void>();

  constructor() {
    const sampledPiano = new SampledPiano();
    this.instruments.set('acoustic_piano', sampledPiano);

    for (const info of INSTRUMENT_LIST) {
      if (info.id !== 'acoustic_piano') {
        this.instruments.set(info.id, new SynthInstrument(info.id, info.name));
      }
    }

    for (const inst of this.instruments.values()) {
      if (inst.onStatusChange) {
        inst.onStatusChange(() => {
          if (inst.id === this.currentInstrumentId) {
            this.notifyStatusListeners();
          }
        });
      }
    }

    try {
      const stored = localStorage.getItem(INSTRUMENT_STORAGE_KEY) as InstrumentId | null;
      if (stored && INSTRUMENT_LIST.some((inst) => inst.id === stored)) {
        this.currentInstrumentId = stored;
      }
    } catch {
      // ignore
    }

    const currentInst = this.instruments.get(this.currentInstrumentId);
    if (currentInst && !currentInst.isLoaded) {
      void currentInst.init();
    }
  }

  getInstrument(): InstrumentId {
    return this.currentInstrumentId;
  }

  setInstrument(id: InstrumentId): void {
    if (INSTRUMENT_LIST.some((inst) => inst.id === id)) {
      if (this.currentInstrumentId !== id) {
        void this.stopAll();
        this.currentInstrumentId = id;
        try {
          localStorage.setItem(INSTRUMENT_STORAGE_KEY, id);
        } catch {
          // ignore
        }
        const inst = this.instruments.get(id);
        if (inst && !inst.isLoaded) {
          void inst.init(this.context || undefined);
        }
        this.notifyStatusListeners();
      }
    }
  }

  async ensureContext(): Promise<AudioContext> {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    const rawCtx = Tone.getContext().rawContext as AudioContext;
    if (!this.context) {
      this.context = rawCtx;
    }
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }

    const activeInst = this.instruments.get(this.currentInstrumentId);
    if (activeInst) {
      await activeInst.init(this.context);
    }

    return this.context;
  }

  async playNote(note: number, instrumentId?: InstrumentId): Promise<void> {
    const ctx = await this.ensureContext();
    const instId = instrumentId || this.currentInstrumentId;
    const inst = this.instruments.get(instId);

    if (!inst) return;

    if (instId !== this.currentInstrumentId) {
      await inst.init(ctx);
    }

    const currentCount = this.activeNoteRefCount.get(note) || 0;
    this.activeNoteRefCount.set(note, currentCount + 1);

    inst.triggerAttack(note);
  }

  async stopNote(note: number): Promise<void> {
    const count = this.activeNoteRefCount.get(note) || 0;
    if (count <= 0) return;

    const nextCount = count - 1;
    if (nextCount <= 0) {
      this.activeNoteRefCount.delete(note);
      const inst = this.instruments.get(this.currentInstrumentId);
      if (inst) {
        inst.triggerRelease(note);
      }
    } else {
      this.activeNoteRefCount.set(note, nextCount);
    }
  }

  async playChord(notes: number[], instrumentId?: InstrumentId): Promise<void> {
    await Promise.all(notes.map((note) => this.playNote(note, instrumentId)));
  }

  async stopChord(notes: number[]): Promise<void> {
    await Promise.all(notes.map((note) => this.stopNote(note)));
  }

  async stopAll(): Promise<void> {
    this.activeNoteRefCount.clear();
    for (const inst of this.instruments.values()) {
      inst.stopAll();
    }
  }

  getInstrumentStatus(id?: InstrumentId): InstrumentStatus {
    const inst = this.instruments.get(id || this.currentInstrumentId);
    if (!inst) return { isLoaded: true, loadError: null };
    return { isLoaded: inst.isLoaded, loadError: inst.loadError };
  }

  onStatusChange(callback: (status: InstrumentStatus) => void): () => void {
    this.statusListeners.add(callback);
    callback(this.getInstrumentStatus());
    return () => {
      this.statusListeners.delete(callback);
    };
  }

  private notifyStatusListeners(): void {
    const status = this.getInstrumentStatus();
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }
}

export const audioEngine = new AudioEngine();
