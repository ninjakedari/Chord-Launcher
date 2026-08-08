import { midiToFrequency } from '../types/note';

type ActiveOscillator = {
  oscillator: OscillatorNode;
  gain: GainNode;
};

export class AudioEngine {
  private context: AudioContext | null = null;
  private activeNotes = new Map<number, ActiveOscillator>();

  async ensureContext(): Promise<AudioContext> {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
    return this.context;
  }

  async playNote(note: number): Promise<void> {
    const ctx = await this.ensureContext();
    if (this.activeNotes.has(note)) return;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.value = midiToFrequency(note);

    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.15, now + 0.1);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(now);

    this.activeNotes.set(note, { oscillator, gain });
  }

  async stopNote(note: number): Promise<void> {
    const active = this.activeNotes.get(note);
    if (!active || !this.context) return;

    const { oscillator, gain } = active;
    const now = this.context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    oscillator.stop(now + 0.1);

    this.activeNotes.delete(note);
  }

  async playChord(notes: number[]): Promise<void> {
    await Promise.all(notes.map((note) => this.playNote(note)));
  }

  async stopChord(notes: number[]): Promise<void> {
    await Promise.all(notes.map((note) => this.stopNote(note)));
  }

  async stopAll(): Promise<void> {
    const notes = [...this.activeNotes.keys()];
    await this.stopChord(notes);
  }
}

export const audioEngine = new AudioEngine();
