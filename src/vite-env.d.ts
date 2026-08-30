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
          root?: string;
          quality?: string;
          favorite?: boolean;
          lastUsedAt?: number;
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
          root?: string;
          quality?: string;
          favorite?: boolean;
          lastUsedAt?: number;
        }>,
      ) => Promise<void>;
      exportBackup?: (
        content: string,
        defaultFilename: string,
      ) => Promise<{ canceled: boolean; filePath?: string; error?: string }>;
      importBackup?: () => Promise<{
        canceled: boolean;
        filePath?: string;
        content?: string;
        error?: string;
      }>;
      saveAutoBackup?: (
        content: string,
        defaultFilename: string,
      ) => Promise<{ success: boolean; filePath?: string; error?: string }>;
    };
  }
}
