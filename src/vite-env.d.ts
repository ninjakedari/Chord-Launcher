/// <reference types="vite/client" />

export {};

declare global {
  interface Window {
    chordStorage?: {
      load: () => Promise<
        Array<{
          id: string;
          name: string;
          shortcut:
            | {
                keys: string[];
                ctrl?: boolean;
                shift?: boolean;
                alt?: boolean;
              }
            | string;
          notes: number[];
        }>
      >;
      save: (
        chords: Array<{
          id: string;
          name: string;
          shortcut:
            | {
                keys: string[];
                ctrl?: boolean;
                shift?: boolean;
                alt?: boolean;
              }
            | string;
          notes: number[];
        }>,
      ) => Promise<void>;
    };
  }
}
