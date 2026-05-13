import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import BlochSphere from './BlochSphere'

function Stars() {
  const ref = useRef()
  const positions = new Float32Array(
    Array.from({ length: 1800 }, () => (Math.random() - 0.5) * 80)
  )
  useFrame(() => {
    if (ref.current) ref.current.rotation.y += 0.0002
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#8888cc" size={0.12} sizeAttenuation transparent opacity={0.7} />
    </points>
  )
}

function AnimatedBlochSphere() {
  const blochRef = useRef([0, 1, 0])
  useFrame((state) => {
    const t = state.clock.elapsedTime
    const theta = Math.PI / 2 + 0.5 * Math.sin(t * 0.35)
    const phi = t * 0.4
    blochRef.current = [
      Math.sin(theta) * Math.cos(phi),
      Math.cos(theta),
      Math.sin(theta) * Math.sin(phi),
    ]
  })
  // Pass a live blochXYZ by reading from ref each frame via a wrapper
  return <LiveBloch blochRef={blochRef} />
}

function LiveBloch({ blochRef }) {
  const groupRef = useRef()
  useFrame(() => {
    if (groupRef.current) groupRef.current.rotation.y += 0.003
  })
  return (
    <group ref={groupRef}>
      <BlochSphere blochXYZ={blochRef.current} radius={2} showLabels={true} />
    </group>
  )
}

export default function HeroSection({ onStart }) {
  return (
    <div className="hero">
      {/* Navigation */}
      <nav className="hero-nav">
        <div className="hero-logo">
          <span className="logo-icon">⬡</span>
          <span className="logo-text">QubitInsider</span>
        </div>
        <button className="btn-primary" onClick={onStart}>Launch Simulator</button>
      </nav>

      {/* 3D Canvas */}
      <div className="hero-canvas">
        <Canvas camera={{ position: [0, 0, 6], fov: 55 }} gl={{ antialias: true }}>
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={0.8} />
          <pointLight position={[-5, 3, -5]} color="#7b2dff" intensity={1.5} />
          <pointLight position={[5, -3, 5]} color="#00d4ff" intensity={1.5} />
          <Stars />
          <AnimatedBlochSphere />
          <OrbitControls enableZoom={false} autoRotate={false} enablePan={false} />
          <EffectComposer>
            <Bloom luminanceThreshold={0.3} luminanceSmoothing={0.85} intensity={1.2} />
          </EffectComposer>
        </Canvas>
      </div>

      {/* Hero content */}
      <div className="hero-content">
        <div className="hero-badge">Quantum Computing Visualiser</div>
        <h1 className="hero-title">
          Explore the <span className="gradient-text">Quantum</span> World
        </h1>
        <p className="hero-subtitle">
          Interact with qubits in 3D. Apply quantum gates, create superposition,
          entangle qubits, and watch quantum mechanics unfold on the Bloch sphere.
        </p>
        <div className="hero-features">
          <div className="feature-chip">⟨ψ| Bloch Sphere</div>
          <div className="feature-chip">↯ Superposition</div>
          <div className="feature-chip">∞ Entanglement</div>
          <div className="feature-chip">⊞ Quantum Gates</div>
        </div>
        <button className="btn-hero" onClick={onStart}>
          Start Simulating
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </div>

      {/* Scroll hint */}
      <div className="hero-scroll">
        <div className="scroll-line" />
        <span>Scroll to explore</span>
      </div>
    </div>
  )
}
