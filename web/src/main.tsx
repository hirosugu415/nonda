import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material'
import App from './App.tsx'
import { registerSW } from './push.ts'

const theme = createTheme({
  palette: {
    primary: { main: '#0f766e' },
    secondary: { main: '#f59e0b' },
    background: { default: '#f0fdfa' },
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: '"Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", system-ui, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
  },
})

registerSW().catch(console.error)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </StrictMode>,
)
