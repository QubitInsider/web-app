import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import BlochSphere from './BlochSphere'
import { formatC, probabilities, reducedBlochXYZ_0, reducedBlochXYZ_1 } from '../utils/quantum'

function ProbBar({ label, value, color }) {
  return (
    <div className="prob-row">
      <span className="prob-label">{label}</span>
      <div className="prob-bar-bg">
        <div className="prob-bar-fill" style={{ width: `${value * 100}%`, background: color }} />
      </div>
      <span className="prob-value">{(value * 100).toFixed(1)}%</span>
    </div>
  )
}

export default function QubitCard({
  qubit,
  entangledPair,
  selected,
  cnotRole,
  onClick,
  measureResult,
}) {
  const isEntangled = !!entangledPair

  // Compute Bloch vector
  let blochXYZ
  let p0, p1
  if (isEntangled) {
    const isQ0 = entangledPair.qubit0Id === qubit.id
    blochXYZ = isQ0
      ? reducedBlochXYZ_0(entangledPair.joint)
      : reducedBlochXYZ_1(entangledPair.joint)
    // Probability from Bloch vector z component: P(0) = (1 + z) / 2
    const z = blochXYZ[2]
    p0 = (1 + blochXYZ[1]) / 2  // using Y axis (|0⟩ is top)
    p1 = 1 - p0
    // Actually for our coord system: P(0) = (1 + bz) / 2 where bz is the z-component of Bloch
    // But our Bloch Y maps to quantum Z (|0⟩ up), so p0 = (1 + blochXYZ[1]) / 2
  } else {
    blochXYZ = qubit.blochXYZ
    ;[p0, p1] = probabilities(qubit.state)
  }

  return (
    <div
      className={`qubit-card ${selected ? 'qubit-selected' : ''} ${isEntangled ? 'qubit-entangled' : ''} ${cnotRole ? `cnot-${cnotRole}` : ''}`}
      onClick={onClick}
    >
      <div className="qubit-header">
        <span className="qubit-name">{qubit.name}</span>
        <div className="qubit-badges">
          {isEntangled && <span className="badge badge-entangled">entangled</span>}
          {!isEntangled && (p0 > 0.01 && p0 < 0.99) && <span className="badge badge-super">superposition</span>}
          {cnotRole === 'control' && <span className="badge badge-control">control</span>}
          {cnotRole === 'target' && <span className="badge badge-target">target</span>}
        </div>
      </div>

      {/* 3D Bloch sphere */}
      <div className="qubit-sphere-wrap">
        <Canvas
          camera={{ position: [0, 0, 3.2], fov: 50 }}
          gl={{ antialias: true, alpha: true }}
          style={{ background: 'transparent' }}
        >
          <ambientLight intensity={0.5} />
          <pointLight position={[3, 3, 3]} color="#00d4ff" intensity={1} />
          <pointLight position={[-3, -2, -3]} color="#7b2dff" intensity={0.8} />
          <BlochSphere blochXYZ={blochXYZ} entangled={isEntangled} radius={1} showLabels={false} />
          <OrbitControls enableZoom={false} enablePan={false} />
        </Canvas>
      </div>

      {/* State info */}
      <div className="qubit-state">
        {!isEntangled && (
          <div className="state-vector">
            <span className="state-label">|ψ⟩ = </span>
            <span className="state-alpha">{formatC(qubit.state[0])}|0⟩</span>
            <span> + </span>
            <span className="state-beta">{formatC(qubit.state[1])}|1⟩</span>
          </div>
        )}
        {isEntangled && (
          <div className="state-vector entangled-label">
            Joint entangled state — see partner qubit
          </div>
        )}

        <ProbBar label="|0⟩" value={p0} color="#44ff88" />
        <ProbBar label="|1⟩" value={p1} color="#ff8800" />
      </div>

      {/* Measurement result flash */}
      {measureResult !== undefined && (
        <div className="measure-result">
          Measured: |{measureResult}⟩
        </div>
      )}
    </div>
  )
}
