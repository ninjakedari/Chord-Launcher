export type Chord = {
  id: string;
  name: string;
  shortcut: string;
  notes: number[];
};

export function createChordId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
