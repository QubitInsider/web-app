import { useState } from 'react'
import HeroSection from './components/HeroSection'
import SimulatorView from './components/SimulatorView'

export default function App() {
  const [view, setView] = useState('hero')
  return view === 'hero'
    ? <HeroSection onStart={() => setView('simulator')} />
    : <SimulatorView onBack={() => setView('hero')} />
}
