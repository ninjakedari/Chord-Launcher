import { InputMode } from '../../types/inputMode';
import './InputModeSwitch.css';

interface InputModeSwitchProps {
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
}

export function InputModeSwitch({ mode, onModeChange }: InputModeSwitchProps) {
  return (
    <div className="input-mode-switch-container">
      <div className="input-mode-switch-row">
        <span className="input-mode-label">Input Mode:</span>
        <div className="input-mode-toggle" role="radiogroup" aria-label="Input Mode">
          <button
            type="button"
            className={`mode-btn ${mode === 'piano' ? 'active' : ''}`}
            onClick={() => onModeChange('piano')}
            aria-checked={mode === 'piano'}
            role="radio"
          >
            🎹 Piano
          </button>
          <button
            type="button"
            className={`mode-btn ${mode === 'chord' ? 'active' : ''}`}
            onClick={() => onModeChange('chord')}
            aria-checked={mode === 'chord'}
            role="radio"
          >
            🎼 Chords
          </button>
        </div>
      </div>
      <p className="input-mode-description">
        {mode === 'piano'
          ? 'Keyboard controls the piano.'
          : 'Keyboard triggers saved chord shortcuts.'}
      </p>
    </div>
  );
}
