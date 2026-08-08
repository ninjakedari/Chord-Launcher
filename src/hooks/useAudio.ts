import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine, InstrumentId } from '../audio/AudioEngine';

export function useAudio() {
  const initialized = useRef(false);
  const [instrument, setInstrumentState] = useState<InstrumentId>(() => audioEngine.getInstrument());

  const init = useCallback(async () => {
    if (!initialized.current) {
      await audioEngine.ensureContext();
      initialized.current = true;
    }
  }, []);

  const setInstrument = useCallback((id: InstrumentId) => {
    audioEngine.setInstrument(id);
    setInstrumentState(id);
  }, []);

  const playNote = useCallback(
    async (note: number) => {
      await init();
      await audioEngine.playNote(note);
    },
    [init],
  );

  const stopNote = useCallback(async (note: number) => {
    await audioEngine.stopNote(note);
  }, []);

  const playChord = useCallback(
    async (notes: number[]) => {
      await init();
      await audioEngine.playChord(notes);
    },
    [init],
  );

  const stopChord = useCallback(async (notes: number[]) => {
    await audioEngine.stopChord(notes);
  }, []);

  useEffect(() => {
    return () => {
      void audioEngine.stopAll();
    };
  }, []);

  return { instrument, setInstrument, playNote, stopNote, playChord, stopChord, init };
}
