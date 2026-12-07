import { createTheme } from '@mui/material'

export const colors = {
  ink: '#1c2423',
  accent: '#0f766e',
  accentSoft: '#e6f2f0',
  warn: '#b45309',
  rest: '#eceeed',
}

export const theme = createTheme({
  palette: {
    primary: { main: colors.accent },
    secondary: { main: '#b45309' },
    background: { default: '#f6f6f4', paper: '#ffffff' },
    text: { primary: colors.ink, secondary: '#6b7372' },
    divider: 'rgba(28,36,35,0.08)',
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Zen Kaku Gothic New", "Hiragino Sans", system-ui, sans-serif',
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: '#f6f6f4', WebkitTapHighlightColor: 'transparent', overscrollBehaviorY: 'none' },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { borderRadius: 16, border: '1px solid rgba(28,36,35,0.08)' } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 10 } },
    },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 18 } } },
  },
})
