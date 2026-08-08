import { useCallback, useEffect, useRef } from 'react';
import { audioEngine } from '../audio/AudioEngine';

export function useAudio() {
  const initialized = useRef(false);

  const init = useCallback(async () => {
    if (!initialized.current) {
      await audioEngine.ensureContext();
      initialized.current = true;
    }
  }, []);

  const playNote = useCallback(async (note: number) => {
    await init();
    await audioEngine.playNote(note);
  }, [init]);

  const stopNote = useCallback(async (note: number) => {
    await audioEngine.stopNote(note);
  }, []);

  const playChord = useCallback(async (notes: number[]) => {
    await init();
    await audioEngine.playChord(notes);
  }, [init]);

  const stopChord = useCallback(async (notes: number[]) => {
    await audioEngine.stopChord(notes);
  }, []);

  useEffect(() => {
    return () => {
      void audioEngine.stopAll();
    };
  }, []);

  return { playNote, stopNote, playChord, stopChord, init };
}
