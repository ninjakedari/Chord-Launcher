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

export interface InstrumentStatus {
  isLoaded: boolean;
  loadError: string | null;
}

export interface Instrument {
  id: InstrumentId;
  name: string;
  isLoaded: boolean;
  loadError: string | null;
  init: (context?: AudioContext) => Promise<void>;
  triggerAttack: (midi: number) => void;
  triggerRelease: (midi: number) => void;
  stopAll: () => void;
  onStatusChange?: (callback: (status: InstrumentStatus) => void) => void;
}
