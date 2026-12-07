import { createTheme } from '@mui/material'

export const brand = {
  gradient: 'linear-gradient(140deg, #2dd4bf 0%, #0d9488 45%, #115e59 100%)',
  ink: '#0b1f1d',
  soft: '#ecfdf8',
}

export const theme = createTheme({
  palette: {
    primary: { main: '#0d9488', dark: '#115e59', light: '#5eead4' },
    secondary: { main: '#f59e0b' },
    background: { default: '#f5f7f6', paper: '#ffffff' },
    text: { primary: brand.ink, secondary: '#5b6b69' },
    divider: 'rgba(11,31,29,0.07)',
  },
  shape: { borderRadius: 20 },
  typography: {
    fontFamily: '"Zen Kaku Gothic New", "Hiragino Sans", system-ui, sans-serif',
    h4: { fontWeight: 900, letterSpacing: '-0.01em' },
    h5: { fontWeight: 900 },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 700, letterSpacing: '0.02em' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: '#f5f7f6',
          backgroundImage:
            'radial-gradient(1200px 500px at 50% -200px, rgba(45,212,191,0.22), transparent 70%)',
          backgroundAttachment: 'fixed',
          WebkitTapHighlightColor: 'transparent',
          overscrollBehaviorY: 'none',
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          borderRadius: 24,
          border: '1px solid rgba(11,31,29,0.06)',
          boxShadow: '0 1px 2px rgba(11,31,29,0.04), 0 12px 32px -16px rgba(11,31,29,0.18)',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999, paddingInline: 20 } },
    },
    MuiDialog: {
      styleOverrides: { paper: { borderRadius: 28 } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { borderRadius: 14 } },
    },
  },
})
