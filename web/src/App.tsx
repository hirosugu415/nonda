import { useState } from 'react'
import { Container } from '@mui/material'
import { loadState, saveState, type LocalState } from './storage.ts'
import ModeSelect from './screens/ModeSelect.tsx'
import PatientSetup from './screens/PatientSetup.tsx'
import PatientHome from './screens/PatientHome.tsx'
import FamilySetup from './screens/FamilySetup.tsx'
import FamilyHome from './screens/FamilyHome.tsx'

type Draft = 'patient' | 'family' | null

export default function App() {
  const [state, setState] = useState<LocalState | null>(() => loadState())
  const [draft, setDraft] = useState<Draft>(null)

  const update = (s: LocalState | null) => {
    saveState(s)
    setState(s)
    setDraft(null)
  }

  let content
  if (state?.mode === 'patient') content = <PatientHome state={state} onChange={update} />
  else if (state?.mode === 'family') content = <FamilyHome state={state} onChange={update} />
  else if (draft === 'patient') content = <PatientSetup onDone={update} onBack={() => setDraft(null)} />
  else if (draft === 'family') content = <FamilySetup onDone={update} onBack={() => setDraft(null)} />
  else content = <ModeSelect onSelect={setDraft} />

  return (
    <Container maxWidth="sm" sx={{ py: 3, pb: 'calc(24px + env(safe-area-inset-bottom))' }}>
      {content}
    </Container>
  )
}
