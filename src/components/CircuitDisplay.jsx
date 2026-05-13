export default function CircuitDisplay({ circuit, qubits }) {
  if (circuit.length === 0) return null

  const qubitIds = qubits.map(q => q.id)
  const steps = Math.min(circuit.length, 20) // show last 20 ops

  const recentCircuit = circuit.slice(-steps)

  return (
    <div className="circuit-display">
      <div className="panel-label">Circuit History</div>
      <div className="circuit-scroll">
        {recentCircuit.map((op, i) => (
          <div key={i} className="circuit-op">
            <span className="circuit-gate">{op.gate}</span>
            <span className="circuit-on">on {op.qubitName}</span>
            {op.gate === 'CNOT' && op.targetName && (
              <span className="circuit-on">→ {op.targetName}</span>
            )}
            {op.gate === 'M' && op.result !== undefined && (
              <span className="circuit-result">= |{op.result}⟩</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
