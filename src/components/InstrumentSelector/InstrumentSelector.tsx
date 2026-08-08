import { INSTRUMENT_LIST, InstrumentId } from '../../audio/AudioEngine';
import './InstrumentSelector.css';

interface InstrumentSelectorProps {
  currentInstrument: InstrumentId;
  onSelectInstrument: (id: InstrumentId) => void;
}

export function InstrumentSelector({ currentInstrument, onSelectInstrument }: InstrumentSelectorProps) {
  return (
    <div className="instrument-selector">
      <label htmlFor="instrument-select" className="instrument-label">
        Instrument
      </label>
      <select
        id="instrument-select"
        className="instrument-dropdown"
        value={currentInstrument}
        onChange={(e) => onSelectInstrument(e.target.value as InstrumentId)}
      >
        {INSTRUMENT_LIST.map((inst) => (
          <option key={inst.id} value={inst.id}>
            {inst.name}
          </option>
        ))}
      </select>
    </div>
  );
}
