import { INSTRUMENT_LIST, InstrumentId, InstrumentStatus } from '../../audio/AudioEngine';
import './InstrumentSelector.css';

interface InstrumentSelectorProps {
  currentInstrument: InstrumentId;
  status: InstrumentStatus;
  onSelectInstrument: (id: InstrumentId) => void;
}

export function InstrumentSelector({ currentInstrument, status, onSelectInstrument }: InstrumentSelectorProps) {
  return (
    <div className="instrument-selector-container">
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
      {currentInstrument === 'acoustic_piano' && (
        <div className="instrument-status-badge">
          {!status.isLoaded && !status.loadError && (
            <span className="instrument-status loading">
              <span className="status-dot pulsing" /> Loading piano…
            </span>
          )}
          {status.loadError && (
            <span className="instrument-status error">
              <span className="status-dot error-dot" /> {status.loadError}
            </span>
          )}
          {status.isLoaded && (
            <span className="instrument-status ready">
              <span className="status-dot ready-dot" /> Piano ready
            </span>
          )}
        </div>
      )}
    </div>
  );
}
