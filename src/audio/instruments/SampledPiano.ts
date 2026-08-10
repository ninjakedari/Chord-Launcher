import * as Tone from 'tone';
import { Instrument, InstrumentStatus } from '../types';
import { midiToToneNote } from '../noteUtils';

export class SampledPiano implements Instrument {
  readonly id = 'acoustic_piano' as const;
  readonly name = 'Acoustic Piano';

  isLoaded = false;
  loadError: string | null = null;

  private sampler: Tone.Sampler | null = null;
  private statusCallback?: (status: InstrumentStatus) => void;
  private initPromise: Promise<void> | null = null;

  onStatusChange(callback: (status: InstrumentStatus) => void): void {
    this.statusCallback = callback;
    callback({ isLoaded: this.isLoaded, loadError: this.loadError });
  }

  private notifyStatus(): void {
    if (this.statusCallback) {
      this.statusCallback({ isLoaded: this.isLoaded, loadError: this.loadError });
    }
  }

  async init(context?: AudioContext): Promise<void> {
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        if (context && Tone.getContext().rawContext !== context) {
          Tone.setContext(context);
        }

        const baseUrl =
          typeof window !== 'undefined' && window.location.protocol === 'file:'
            ? './samples/piano/'
            : '/samples/piano/';

        return new Promise<void>((resolve) => {
          this.sampler = new Tone.Sampler({
            urls: {
              C2: 'C2.mp3',
              'D#2': 'Ds2.mp3',
              'F#2': 'Fs2.mp3',
              A2: 'A2.mp3',
              C3: 'C3.mp3',
              'D#3': 'Ds3.mp3',
              'F#3': 'Fs3.mp3',
              A3: 'A3.mp3',
              C4: 'C4.mp3',
              'D#4': 'Ds4.mp3',
              'F#4': 'Fs4.mp3',
              A4: 'A4.mp3',
              C5: 'C5.mp3',
              'D#5': 'Ds5.mp3',
              'F#5': 'Fs5.mp3',
              A5: 'A5.mp3',
              C6: 'C6.mp3',
              'D#6': 'Ds6.mp3',
              'F#6': 'Fs6.mp3',
              A6: 'A6.mp3',
            },
            baseUrl,
            release: 1.2,
            onload: () => {
              this.isLoaded = true;
              this.loadError = null;
              this.notifyStatus();
              resolve();
            },
            onerror: (err) => {
              console.error('Error loading piano samples:', err);
              this.loadError = 'Failed to load piano samples';
              this.isLoaded = false;
              this.notifyStatus();
              resolve();
            },
          }).toDestination();
        });
      } catch (err) {
        console.error('Error initializing SampledPiano:', err);
        this.loadError = 'Failed to initialize audio engine';
        this.isLoaded = false;
        this.notifyStatus();
      }
    })();

    return this.initPromise;
  }

  triggerAttack(midi: number): void {
    if (!this.sampler || !this.isLoaded) {
      return;
    }
    try {
      const noteName = midiToToneNote(midi);
      this.sampler.triggerAttack(noteName);
    } catch (err) {
      console.warn('Error triggering attack for note', midi, err);
    }
  }

  triggerRelease(midi: number): void {
    if (!this.sampler || !this.isLoaded) {
      return;
    }
    try {
      const noteName = midiToToneNote(midi);
      this.sampler.triggerRelease(noteName);
    } catch (err) {
      console.warn('Error triggering release for note', midi, err);
    }
  }

  stopAll(): void {
    if (this.sampler && this.isLoaded) {
      try {
        this.sampler.releaseAll();
      } catch {
        // ignore
      }
    }
  }
}
