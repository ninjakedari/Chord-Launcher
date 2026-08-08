/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    chordStorage?: {
      load: () => Promise<
        Array<{
          id: string;
          name: string;
          shortcut: string;
          notes: number[];
        }>
      >;
      save: (
        chords: Array<{
          id: string;
          name: string;
          shortcut: string;
          notes: number[];
        }>,
      ) => Promise<void>;
    };
  }
}
