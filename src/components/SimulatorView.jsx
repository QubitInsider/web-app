import { useState, useCallback } from 'react'
import {
  C, applyGate, applyGate4, applyGateOnQubit0, applyGateOnQubit1,
  GATES, CNOT_GATE, tensorProduct2, stateToBlochXYZ,
  reducedBlochXYZ_0, reducedBlochXYZ_1,
  measure, isEntangled as checkEntangled,
} from '../utils/quantum'
import QubitCard from './QubitCard'
import GatesPanel from './GatesPanel'
import CircuitDisplay from './CircuitDisplay'

const SUBSCRIPTS = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉']

const newQubit = (id) => ({
  id,
  name: `q${SUBSCRIPTS[id] || id}`,
  state: [C(1), C(0)],
  blochXYZ: [0, 1, 0],
  entangledPairId: null,
})

const initialState = {
  qubits: [newQubit(0)],
  entangledPairs: [],
  circuit: [],
  selectedGate: null,
  cnotStep: 'control',
  cnotControlId: null,
  measureResults: {},
}

export default function SimulatorView({ onBack }) {
  const [state, setState] = useState(initialState)

  const { qubits, entangledPairs, circuit, selectedGate, cnotStep, cnotControlId, measureResults } = state

  const patch = (updates) => setState(prev => ({ ...prev, ...updates }))

  const addQubit = () => {
    if (qubits.length >= 6) return
    const id = Math.max(...qubits.map(q => q.id)) + 1
    patch({ qubits: [...qubits, newQubit(id)] })
  }

  const resetAll = () => setState(initialState)

  const getEntangledPair = (qubitId) =>
    entangledPairs.find(ep => ep.qubit0Id === qubitId || ep.qubit1Id === qubitId) || null

  const applySingleGate = useCallback((gateName, qubitId) => {
    const gate = GATES[gateName]
    const ep = entangledPairs.find(p => p.qubit0Id === qubitId || p.qubit1Id === qubitId)
    const qubit = qubits.find(q => q.id === qubitId)

    let newQubits = qubits
    let newPairs = entangledPairs

    if (ep) {
      const isQ0 = ep.qubit0Id === qubitId
      const newJoint = isQ0
        ? applyGateOnQubit0(gate, ep.joint)
        : applyGateOnQubit1(gate, ep.joint)
      newPairs = entangledPairs.map(p => p.id === ep.id ? { ...p, joint: newJoint } : p)
    } else {
      const newState = applyGate(gate, qubit.state)
      newQubits = qubits.map(q =>
        q.id === qubitId
          ? { ...q, state: newState, blochXYZ: stateToBlochXYZ(newState) }
          : q
      )
    }

    patch({
      qubits: newQubits,
      entangledPairs: newPairs,
      circuit: [...circuit, { gate: gateName, qubitName: qubit.name }],
      selectedGate: null,
    })
  }, [qubits, entangledPairs, circuit])

  const applyCNOT = useCallback((controlId, targetId) => {
    const control = qubits.find(q => q.id === controlId)
    const target = qubits.find(q => q.id === targetId)
    if (!control || !target || controlId === targetId) return

    // Both must be free (not already in an entangled pair) for this simplified version
    const controlEp = getEntangledPair(controlId)
    const targetEp = getEntangledPair(targetId)
    if (controlEp || targetEp) {
      // Advanced: apply CNOT within existing entangled pair — skip for now
      patch({ selectedGate: null, cnotStep: 'control', cnotControlId: null })
      return
    }

    const joint = tensorProduct2(control.state, target.state)
    const newJoint = applyGate4(CNOT_GATE, joint)
    const entangled = checkEntangled(newJoint)

    const epId = `ep-${Date.now()}`
    const newPair = { id: epId, qubit0Id: controlId, qubit1Id: targetId, joint: newJoint }

    const newQubits = qubits.map(q => {
      if (q.id === controlId || q.id === targetId) {
        return { ...q, entangledPairId: epId }
      }
      return q
    })

    patch({
      qubits: newQubits,
      entangledPairs: [...entangledPairs, newPair],
      circuit: [...circuit, { gate: 'CNOT', qubitName: control.name, targetName: target.name }],
      selectedGate: null,
      cnotStep: 'control',
      cnotControlId: null,
    })
  }, [qubits, entangledPairs, circuit])

  const applyMeasure = useCallback((qubitId) => {
    const qubit = qubits.find(q => q.id === qubitId)
    const ep = getEntangledPair(qubitId)

    let outcome, newQubits, newPairs, newCircuit

    if (ep) {
      const isQ0 = ep.qubit0Id === qubitId
      const joint = ep.joint
      // Probabilities
      const [p00, p01, p10, p11] = joint.map(c => c.re ** 2 + c.im ** 2)
      const p0 = isQ0 ? p00 + p01 : p00 + p10
      outcome = Math.random() < p0 ? 0 : 1

      // Collapse joint state, get remaining qubit state
      let remainState
      if (isQ0) {
        if (outcome === 0) {
          const norm = Math.sqrt(p00 + p01)
          remainState = [
            { re: joint[0].re / norm, im: joint[0].im / norm },
            { re: joint[1].re / norm, im: joint[1].im / norm },
          ]
        } else {
          const norm = Math.sqrt(p10 + p11)
          remainState = [
            { re: joint[2].re / norm, im: joint[2].im / norm },
            { re: joint[3].re / norm, im: joint[3].im / norm },
          ]
        }
      } else {
        if (outcome === 0) {
          const norm = Math.sqrt(p00 + p10)
          remainState = [
            { re: joint[0].re / norm, im: joint[0].im / norm },
            { re: joint[2].re / norm, im: joint[2].im / norm },
          ]
        } else {
          const norm = Math.sqrt(p01 + p11)
          remainState = [
            { re: joint[1].re / norm, im: joint[1].im / norm },
            { re: joint[3].re / norm, im: joint[3].im / norm },
          ]
        }
      }

      const measuredState = outcome === 0 ? [C(1), C(0)] : [C(0), C(1)]
      const otherQubitId = isQ0 ? ep.qubit1Id : ep.qubit0Id

      newQubits = qubits.map(q => {
        if (q.id === qubitId) return { ...q, state: measuredState, blochXYZ: stateToBlochXYZ(measuredState), entangledPairId: null }
        if (q.id === otherQubitId) return { ...q, state: remainState, blochXYZ: stateToBlochXYZ(remainState), entangledPairId: null }
        return q
      })
      newPairs = entangledPairs.filter(p => p.id !== ep.id)
    } else {
      const { outcome: o, state: collapsed } = measure(qubit.state)
      outcome = o
      newQubits = qubits.map(q =>
        q.id === qubitId
          ? { ...q, state: collapsed, blochXYZ: stateToBlochXYZ(collapsed) }
          : q
      )
      newPairs = entangledPairs
    }

    newCircuit = [...circuit, { gate: 'M', qubitName: qubit.name, result: outcome }]

    const newMeasureResults = { ...measureResults, [qubitId]: outcome }

    patch({
      qubits: newQubits,
      entangledPairs: newPairs,
      circuit: newCircuit,
      selectedGate: null,
      measureResults: newMeasureResults,
    })

    // Clear the measurement result flash after 2 seconds
    setTimeout(() => {
      setState(prev => {
        const r = { ...prev.measureResults }
        delete r[qubitId]
        return { ...prev, measureResults: r }
      })
    }, 2000)
  }, [qubits, entangledPairs, circuit, measureResults])

  const applyReset = useCallback((qubitId) => {
    const qubit = qubits.find(q => q.id === qubitId)
    const ep = getEntangledPair(qubitId)
    let newQubits = qubits
    let newPairs = entangledPairs

    if (ep) {
      const otherQubitId = ep.qubit0Id === qubitId ? ep.qubit1Id : ep.qubit0Id
      // Both qubits get reset to |0⟩
      newQubits = qubits.map(q => {
        if (q.id === qubitId || q.id === otherQubitId) {
          return { ...q, state: [C(1), C(0)], blochXYZ: [0, 1, 0], entangledPairId: null }
        }
        return q
      })
      newPairs = entangledPairs.filter(p => p.id !== ep.id)
    } else {
      newQubits = qubits.map(q =>
        q.id === qubitId
          ? { ...q, state: [C(1), C(0)], blochXYZ: [0, 1, 0] }
          : q
      )
    }

    patch({
      qubits: newQubits,
      entangledPairs: newPairs,
      circuit: [...circuit, { gate: 'RST', qubitName: qubit.name }],
      selectedGate: null,
    })
  }, [qubits, entangledPairs, circuit])

  const handleQubitClick = (qubitId) => {
    if (!selectedGate) return

    if (selectedGate === 'CNOT') {
      if (cnotStep === 'control') {
        patch({ cnotStep: 'target', cnotControlId: qubitId })
      } else {
        applyCNOT(cnotControlId, qubitId)
      }
    } else if (selectedGate === 'MEASURE') {
      applyMeasure(qubitId)
    } else if (selectedGate === 'RESET') {
      applyReset(qubitId)
    } else {
      applySingleGate(selectedGate, qubitId)
    }
  }

  const handleGateSelect = (gate) => {
    if (selectedGate === gate) {
      patch({ selectedGate: null, cnotStep: 'control', cnotControlId: null })
    } else {
      patch({ selectedGate: gate, cnotStep: 'control', cnotControlId: null })
    }
  }

  const getCnotRole = (qubitId) => {
    if (selectedGate !== 'CNOT') return null
    if (cnotControlId === qubitId) return 'control'
    if (cnotStep === 'target' && cnotControlId !== null && cnotControlId !== qubitId) return 'target'
    return null
  }

  return (
    <div className="simulator">
      {/* Header */}
      <header className="sim-header">
        <div className="sim-logo">
          <button className="btn-ghost" onClick={onBack}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
          </button>
          <span className="logo-icon">⬡</span>
          <span className="logo-text">QubitInsider</span>
        </div>
        <div className="sim-actions">
          <button
            className="btn-secondary"
            onClick={addQubit}
            disabled={qubits.length >= 6}
          >
            + Add Qubit {qubits.length >= 6 && '(max 6)'}
          </button>
          <button className="btn-danger-sm" onClick={resetAll}>Reset All</button>
        </div>
      </header>

      <div className="sim-body">
        {/* Qubits grid */}
        <div className="sim-main">
          <div className="qubits-grid">
            {qubits.map(q => (
              <QubitCard
                key={q.id}
                qubit={q}
                entangledPair={getEntangledPair(q.id)}
                selected={false}
                cnotRole={getCnotRole(q.id)}
                onClick={() => handleQubitClick(q.id)}
                measureResult={measureResults[q.id]}
              />
            ))}
          </div>

          {/* Circuit display */}
          <CircuitDisplay circuit={circuit} qubits={qubits} />
        </div>

        {/* Gates sidebar */}
        <aside className="sim-sidebar">
          <GatesPanel
            selectedGate={selectedGate}
            onGateSelect={handleGateSelect}
            cnotStep={cnotStep}
            hasMultipleQubits={qubits.length >= 2}
          />
        </aside>
      </div>

      {/* Active gate indicator */}
      {selectedGate && (
        <div className="active-gate-banner">
          <span className="gate-symbol-sm">{selectedGate}</span>
          {SINGLE_GATES.includes(selectedGate) && 'selected — click a qubit to apply'}
          {selectedGate === 'CNOT' && cnotStep === 'control' && '— click CONTROL qubit'}
          {selectedGate === 'CNOT' && cnotStep === 'target' && '— now click TARGET qubit'}
          {selectedGate === 'MEASURE' && '— click a qubit to measure'}
          {selectedGate === 'RESET' && '— click a qubit to reset to |0⟩'}
          <button className="btn-xs" onClick={() => patch({ selectedGate: null, cnotStep: 'control', cnotControlId: null })}>✕ Cancel</button>
        </div>
      )}
    </div>
  )
}

const SINGLE_GATES = ['H', 'X', 'Y', 'Z', 'S', 'T']
