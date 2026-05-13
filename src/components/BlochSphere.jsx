import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'

const EQUATOR_PTS = Array.from({ length: 65 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2
  return new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
})
const MERIDIAN_XY = Array.from({ length: 65 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2
  return new THREE.Vector3(Math.cos(a), Math.sin(a), 0)
})
const MERIDIAN_YZ = Array.from({ length: 65 }, (_, i) => {
  const a = (i / 64) * Math.PI * 2
  return new THREE.Vector3(0, Math.sin(a), Math.cos(a))
})

function StateArrow({ blochRef, color = 0xff8800 }) {
  const arrow = useMemo(() => {
    const dir = new THREE.Vector3(0, 1, 0)
    const helper = new THREE.ArrowHelper(dir, new THREE.Vector3(), 0.95, color, 0.22, 0.1)
    helper.line.material.linewidth = 3
    return helper
  }, [color])

  const currentXYZ = useRef([0, 1, 0])

  useFrame(() => {
    const target = blochRef.current
    const cur = currentXYZ.current
    // Lerp toward target
    cur[0] += (target[0] - cur[0]) * 0.1
    cur[1] += (target[1] - cur[1]) * 0.1
    cur[2] += (target[2] - cur[2]) * 0.1
    const len = Math.sqrt(cur[0] ** 2 + cur[1] ** 2 + cur[2] ** 2)
    if (len > 0.01) {
      arrow.setDirection(new THREE.Vector3(cur[0] / len, cur[1] / len, cur[2] / len))
      arrow.setLength(len * 0.95, 0.22, 0.1)
    }
  })

  return <primitive object={arrow} />
}

export default function BlochSphere({
  blochXYZ = [0, 1, 0],
  entangled = false,
  autoRotate = false,
  radius = 1,
  showLabels = true,
}) {
  const groupRef = useRef()
  const blochRef = useRef([...blochXYZ])

  useEffect(() => {
    blochRef.current = [...blochXYZ]
  }, [blochXYZ])

  useFrame((state) => {
    if (autoRotate && groupRef.current) {
      groupRef.current.rotation.y += 0.004
    }
  })

  const sphereColor = entangled ? '#4a1a8a' : '#0d1a4a'
  const wireColor = entangled ? '#9b4dff' : '#2244cc'
  const arrowColor = entangled ? 0x9b4dff : 0xff8800

  const r = radius

  return (
    <group ref={groupRef}>
      {/* Main sphere */}
      <mesh>
        <sphereGeometry args={[r, 48, 48]} />
        <meshPhongMaterial
          color={sphereColor}
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Wireframe overlay */}
      <mesh>
        <sphereGeometry args={[r, 16, 16]} />
        <meshBasicMaterial
          color={wireColor}
          transparent
          opacity={0.12}
          wireframe
        />
      </mesh>

      {/* Great circles */}
      <Line points={EQUATOR_PTS.map(p => p.clone().multiplyScalar(r))} color="#334488" lineWidth={1} transparent opacity={0.5} />
      <Line points={MERIDIAN_XY.map(p => p.clone().multiplyScalar(r))} color="#334488" lineWidth={1} transparent opacity={0.5} />
      <Line points={MERIDIAN_YZ.map(p => p.clone().multiplyScalar(r))} color="#334488" lineWidth={1} transparent opacity={0.5} />

      {/* Axes */}
      <Line points={[new THREE.Vector3(-r * 1.25, 0, 0), new THREE.Vector3(r * 1.25, 0, 0)]} color="#ff4444" lineWidth={1.5} />
      <Line points={[new THREE.Vector3(0, -r * 1.25, 0), new THREE.Vector3(0, r * 1.25, 0)]} color="#44ff88" lineWidth={1.5} />
      <Line points={[new THREE.Vector3(0, 0, -r * 1.25), new THREE.Vector3(0, 0, r * 1.25)]} color="#4488ff" lineWidth={1.5} />

      {/* Pole markers */}
      <mesh position={[0, r, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#44ff88" />
      </mesh>
      <mesh position={[0, -r, 0]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#44ff88" />
      </mesh>

      {/* Labels (always face camera via Html) */}
      {showLabels && (
        <>
          <Html position={[0, r * 1.45, 0]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <span style={{ color: '#44ff88', fontSize: '11px', fontFamily: 'Space Grotesk', fontWeight: 600, whiteSpace: 'nowrap', textShadow: '0 0 8px #44ff88' }}>|0⟩</span>
          </Html>
          <Html position={[0, -r * 1.45, 0]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <span style={{ color: '#44ff88', fontSize: '11px', fontFamily: 'Space Grotesk', fontWeight: 600, whiteSpace: 'nowrap', textShadow: '0 0 8px #44ff88' }}>|1⟩</span>
          </Html>
          <Html position={[r * 1.5, 0, 0]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <span style={{ color: '#ff4444', fontSize: '10px', fontFamily: 'Space Grotesk', fontWeight: 600, textShadow: '0 0 8px #ff4444' }}>X</span>
          </Html>
          <Html position={[0, 0, r * 1.5]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <span style={{ color: '#4488ff', fontSize: '10px', fontFamily: 'Space Grotesk', fontWeight: 600, textShadow: '0 0 8px #4488ff' }}>Z</span>
          </Html>
          <Html position={[-r * 1.5, 0, 0]} center style={{ pointerEvents: 'none', userSelect: 'none' }}>
            <span style={{ color: '#ff6666', fontSize: '10px', fontFamily: 'Space Grotesk', fontWeight: 600, textShadow: '0 0 8px #ff4444' }}>-X</span>
          </Html>
        </>
      )}

      {/* State vector arrow */}
      <StateArrow blochRef={blochRef} color={arrowColor} />

      {/* Entanglement indicator */}
      {entangled && (
        <mesh>
          <sphereGeometry args={[r + 0.06, 32, 32]} />
          <meshBasicMaterial color="#9b4dff" transparent opacity={0.06} wireframe />
        </mesh>
      )}
    </group>
  )
}
