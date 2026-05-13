// Complex number operations
export const C = (re, im = 0) => ({ re, im })
export const cadd = (a, b) => C(a.re + b.re, a.im + b.im)
export const csub = (a, b) => C(a.re - b.re, a.im - b.im)
export const cmul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const cabs2 = (a) => a.re * a.re + a.im * a.im
export const cabs = (a) => Math.sqrt(cabs2(a))
export const cconj = (a) => C(a.re, -a.im)

// Apply 2×2 gate to 2D state
export const applyGate = (M, s) => [
  cadd(cmul(M[0][0], s[0]), cmul(M[0][1], s[1])),
  cadd(cmul(M[1][0], s[0]), cmul(M[1][1], s[1])),
]

// Apply 4×4 gate to 4D state
export const applyGate4 = (M, s) =>
  M.map(row => row.reduce((acc, mij, j) => cadd(acc, cmul(mij, s[j])), C(0)))

// Apply single-qubit gate M to qubit 0 of a 2-qubit joint state (M ⊗ I)
export const applyGateOnQubit0 = (M, j) => {
  const [c00, c01, c10, c11] = j
  return [
    cadd(cmul(M[0][0], c00), cmul(M[0][1], c10)),
    cadd(cmul(M[0][0], c01), cmul(M[0][1], c11)),
    cadd(cmul(M[1][0], c00), cmul(M[1][1], c10)),
    cadd(cmul(M[1][0], c01), cmul(M[1][1], c11)),
  ]
}

// Apply single-qubit gate M to qubit 1 of a 2-qubit joint state (I ⊗ M)
export const applyGateOnQubit1 = (M, j) => {
  const [c00, c01, c10, c11] = j
  return [
    cadd(cmul(M[0][0], c00), cmul(M[0][1], c01)),
    cadd(cmul(M[1][0], c00), cmul(M[1][1], c01)),
    cadd(cmul(M[0][0], c10), cmul(M[0][1], c11)),
    cadd(cmul(M[1][0], c10), cmul(M[1][1], c11)),
  ]
}

const INV_SQRT2 = 1 / Math.SQRT2
const E_IPi4 = C(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4))

// Single-qubit gates
export const GATES = {
  H: [[C(INV_SQRT2), C(INV_SQRT2)], [C(INV_SQRT2), C(-INV_SQRT2)]],
  X: [[C(0), C(1)], [C(1), C(0)]],
  Y: [[C(0), C(0, -1)], [C(0, 1), C(0)]],
  Z: [[C(1), C(0)], [C(0), C(-1)]],
  S: [[C(1), C(0)], [C(0), C(0, 1)]],
  T: [[C(1), C(0)], [C(0), E_IPi4]],
}

// CNOT gate (control = qubit 0, target = qubit 1)
export const CNOT_GATE = [
  [C(1), C(0), C(0), C(0)],
  [C(0), C(1), C(0), C(0)],
  [C(0), C(0), C(0), C(1)],
  [C(0), C(0), C(1), C(0)],
]

// Tensor product of two single-qubit states → 4D joint state
export const tensorProduct2 = (s0, s1) => {
  const [a, b] = s0
  const [c, d] = s1
  return [cmul(a, c), cmul(a, d), cmul(b, c), cmul(b, d)]
}

// |ψ⟩ = α|0⟩ + β|1⟩ → Bloch sphere XYZ (on the unit sphere surface)
export const stateToBlochXYZ = (state) => {
  const [alpha, beta] = state
  const absAlpha = Math.min(1, cabs(alpha))
  const theta = 2 * Math.acos(absAlpha)
  const phiA = Math.atan2(alpha.im, alpha.re)
  const phiB = Math.atan2(beta.im, beta.re)
  const phi = cabs(beta) < 1e-10 ? 0 : phiB - phiA
  return [
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi),
  ]
}

// Reduced Bloch vector for qubit 0 from 2-qubit joint state (may be inside sphere if entangled)
export const reducedBlochXYZ_0 = (joint) => {
  const [c00, c01, c10, c11] = joint
  const rho00 = cabs2(c00) + cabs2(c01)
  const rho11 = cabs2(c10) + cabs2(c11)
  const rho01 = cadd(cmul(c00, cconj(c10)), cmul(c01, cconj(c11)))
  return [2 * rho01.re, -2 * rho01.im, rho00 - rho11]
}

// Reduced Bloch vector for qubit 1 from 2-qubit joint state
export const reducedBlochXYZ_1 = (joint) => {
  const [c00, c01, c10, c11] = joint
  const rho00 = cabs2(c00) + cabs2(c10)
  const rho11 = cabs2(c01) + cabs2(c11)
  const rho01 = cadd(cmul(c00, cconj(c01)), cmul(c10, cconj(c11)))
  return [2 * rho01.re, -2 * rho01.im, rho00 - rho11]
}

// Check if 2-qubit joint state is entangled (det of coefficient matrix ≠ 0)
export const isEntangled = (joint) => {
  const [c00, c01, c10, c11] = joint
  const det = csub(cmul(c00, c11), cmul(c01, c10))
  return cabs(det) > 1e-6
}

// Probabilities of |0⟩ and |1⟩
export const probabilities = (state) => [cabs2(state[0]), cabs2(state[1])]

// Joint probabilities for 2-qubit state
export const probabilities4 = (joint) => joint.map(cabs2)

// Simulate measurement in Z basis — returns outcome (0 or 1) and collapsed state
export const measure = (state) => {
  const p0 = cabs2(state[0])
  const outcome = Math.random() < p0 ? 0 : 1
  return outcome === 0 ? { outcome: 0, state: [C(1), C(0)] } : { outcome: 1, state: [C(0), C(1)] }
}

// Format a complex number for display
export const formatC = (c) => {
  const r = +c.re.toFixed(3)
  const i = +c.im.toFixed(3)
  if (Math.abs(i) < 0.0005) return `${r}`
  if (Math.abs(r) < 0.0005) return `${i}i`
  return `${r}${i >= 0 ? '+' : ''}${i}i`
}

export const GATE_INFO = {
  H: { label: 'H', name: 'Hadamard', desc: 'Creates superposition: |0⟩→(|0⟩+|1⟩)/√2' },
  X: { label: 'X', name: 'Pauli-X', desc: 'Bit flip: |0⟩↔|1⟩ (quantum NOT gate)' },
  Y: { label: 'Y', name: 'Pauli-Y', desc: 'Bit+phase flip with imaginary phase' },
  Z: { label: 'Z', name: 'Pauli-Z', desc: 'Phase flip: |1⟩→−|1⟩, |0⟩ unchanged' },
  S: { label: 'S', name: 'S Gate', desc: 'Quarter-turn phase shift: |1⟩→i|1⟩' },
  T: { label: 'T', name: 'T Gate', desc: 'Eighth-turn phase shift: |1⟩→e^(iπ/4)|1⟩' },
  CNOT: { label: 'CNOT', name: 'CNOT', desc: 'Flips target qubit when control is |1⟩ — creates entanglement' },
  MEASURE: { label: 'M', name: 'Measure', desc: 'Collapse qubit into |0⟩ or |1⟩ probabilistically' },
  RESET: { label: 'RST', name: 'Reset', desc: 'Reset qubit to |0⟩ state' },
}
