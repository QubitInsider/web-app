import { GATE_INFO } from '../utils/quantum'

const SINGLE_GATES = ['H', 'X', 'Y', 'Z', 'S', 'T']

export default function GatesPanel({
  selectedGate,
  onGateSelect,
  cnotStep,
  onMeasure,
  onReset,
  hasMultipleQubits,
}) {
  return (
    <div className="gates-panel">
      <div className="panel-section">
        <div className="panel-label">Single-Qubit Gates</div>
        <div className="gates-grid">
          {SINGLE_GATES.map((g) => (
            <button
              key={g}
              className={`gate-btn ${selectedGate === g ? 'gate-active' : ''}`}
              onClick={() => onGateSelect(g)}
              title={GATE_INFO[g].desc}
            >
              <span className="gate-symbol">{GATE_INFO[g].label}</span>
              <span className="gate-name">{GATE_INFO[g].name}</span>
            </button>
          ))}
        </div>
        {selectedGate && SINGLE_GATES.includes(selectedGate) && (
          <div className="gate-hint">
            Click a qubit to apply <strong>{GATE_INFO[selectedGate].name}</strong>
          </div>
        )}
      </div>

      {hasMultipleQubits && (
        <div className="panel-section">
          <div className="panel-label">Two-Qubit Gates</div>
          <button
            className={`gate-btn gate-btn-wide ${selectedGate === 'CNOT' ? 'gate-active' : ''}`}
            onClick={() => onGateSelect('CNOT')}
            title={GATE_INFO.CNOT.desc}
          >
            <span className="gate-symbol">CNOT</span>
            <span className="gate-name">Entangle</span>
          </button>
          {selectedGate === 'CNOT' && (
            <div className="gate-hint cnot-hint">
              {cnotStep === 'control'
                ? '① Click the CONTROL qubit'
                : '② Click the TARGET qubit'}
            </div>
          )}
        </div>
      )}

      <div className="panel-section">
        <div className="panel-label">Operations</div>
        <button
          className={`gate-btn gate-btn-wide ${selectedGate === 'MEASURE' ? 'gate-active' : ''}`}
          onClick={() => onGateSelect('MEASURE')}
          title={GATE_INFO.MEASURE.desc}
        >
          <span className="gate-symbol">M</span>
          <span className="gate-name">Measure</span>
        </button>
        <button
          className={`gate-btn gate-btn-wide ${selectedGate === 'RESET' ? 'gate-active' : ''}`}
          onClick={() => onGateSelect('RESET')}
          title={GATE_INFO.RESET.desc}
        >
          <span className="gate-symbol">RST</span>
          <span className="gate-name">Reset to |0⟩</span>
        </button>
      </div>

      <div className="panel-section">
        <button className="btn-danger" onClick={onReset}>
          Reset All Qubits
        </button>
      </div>

      <div className="panel-section gate-legend">
        <div className="panel-label">Bloch Sphere Axes</div>
        <div className="legend-item"><span className="axis-dot" style={{ background: '#44ff88' }} />Y — |0⟩ / |1⟩ poles</div>
        <div className="legend-item"><span className="axis-dot" style={{ background: '#ff4444' }} />X — Superposition axis</div>
        <div className="legend-item"><span className="axis-dot" style={{ background: '#4488ff' }} />Z — Phase axis</div>
        <div className="legend-item"><span className="axis-dot" style={{ background: '#ff8800' }} />Arrow — State vector</div>
      </div>
    </div>
  )
}
