import { createTheme, type ThemeOptions } from '@mui/material'

const shared: ThemeOptions = {
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: '"IBM Plex Sans", "Noto Sans Devanagari", "Segoe UI", sans-serif',
    h1: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 650,
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 650,
      letterSpacing: '-0.02em',
    },
    h3: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 650,
    },
    h4: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 650,
    },
    h5: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 650,
    },
    h6: {
      fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 600,
      letterSpacing: '0.01em',
    },
    overline: {
      letterSpacing: '0.14em',
      fontWeight: 700,
    },
  },
}

export const lightTheme = createTheme({
  ...shared,
  palette: {
    mode: 'light',
    primary: {
      main: '#0b4f6c',
      light: '#1a6f92',
      dark: '#07384d',
      contrastText: '#f7fafc',
    },
    secondary: {
      main: '#b45309',
      light: '#d97706',
      dark: '#92400e',
      contrastText: '#fff8f1',
    },
    success: { main: '#1f6f54' },
    warning: { main: '#b45309' },
    error: { main: '#9f1239' },
    background: {
      default: '#eef3f6',
      paper: '#ffffff',
    },
    text: {
      primary: '#12263a',
      secondary: '#4b6174',
    },
    divider: 'rgba(11, 79, 108, 0.12)',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage:
            'radial-gradient(circle at 0% 0%, rgba(11, 79, 108, 0.08), transparent 42%), radial-gradient(circle at 100% 0%, rgba(180, 83, 9, 0.06), transparent 36%), linear-gradient(180deg, #f5f8fa 0%, #e8eef3 100%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingInline: 16,
          transition:
            'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease, background-color 180ms ease, border-color 180ms ease, color 180ms ease',
          '&:hover': {
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(1px) scale(0.98)',
          },
          '&.Mui-disabled': {
            transform: 'none',
          },
        },
        contained: {
          boxShadow: '0 6px 14px rgba(11, 79, 108, 0.18)',
          '&:hover': {
            boxShadow: '0 10px 20px rgba(11, 79, 108, 0.24)',
          },
          '&:active': {
            boxShadow: '0 3px 8px rgba(11, 79, 108, 0.16)',
          },
        },
        containedPrimary: {
          backgroundImage: 'linear-gradient(180deg, #13607f 0%, #0b4f6c 100%)',
        },
        outlined: {
          '&:hover': {
            backgroundColor: 'rgba(11, 79, 108, 0.06)',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease',
          '&:hover': {
            transform: 'scale(1.08)',
          },
          '&:active': {
            transform: 'scale(0.94)',
          },
          '&.Mui-disabled': {
            transform: 'none',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(11, 79, 108, 0.1)',
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: '1px solid rgba(11, 79, 108, 0.1)',
          boxShadow: '0 12px 30px rgba(18, 38, 58, 0.06)',
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: 'small' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(255,255,255,0.9)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(11, 79, 108, 0.04)',
        },
      },
    },
  },
})

export const darkTheme = createTheme({
  ...shared,
  palette: {
    mode: 'dark',
    primary: {
      main: '#5eb3d4',
      light: '#8ecce3',
      dark: '#2f7fa0',
      contrastText: '#062433',
    },
    secondary: {
      main: '#e0a15a',
      light: '#f0c38a',
      dark: '#b67a2f',
      contrastText: '#1a1208',
    },
    success: { main: '#4ade9b' },
    warning: { main: '#f0b35a' },
    error: { main: '#f07189' },
    background: {
      default: '#0b1620',
      paper: '#132230',
    },
    text: {
      primary: '#e8f0f5',
      secondary: '#9db0bf',
    },
    divider: 'rgba(148, 180, 198, 0.16)',
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundImage:
            'radial-gradient(circle at 0% 0%, rgba(94, 179, 212, 0.12), transparent 40%), radial-gradient(circle at 100% 0%, rgba(224, 161, 90, 0.08), transparent 34%), linear-gradient(180deg, #0d1822 0%, #0a141c 100%)',
          backgroundAttachment: 'fixed',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingInline: 16,
          transition:
            'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease, background-color 180ms ease, border-color 180ms ease, color 180ms ease',
          '&:hover': {
            transform: 'translateY(-1px)',
          },
          '&:active': {
            transform: 'translateY(1px) scale(0.98)',
          },
          '&.Mui-disabled': {
            transform: 'none',
          },
        },
        contained: {
          boxShadow: '0 6px 14px rgba(0, 0, 0, 0.28)',
          '&:hover': {
            boxShadow: '0 10px 20px rgba(0, 0, 0, 0.36)',
          },
          '&:active': {
            boxShadow: '0 3px 8px rgba(0, 0, 0, 0.24)',
          },
        },
        containedPrimary: {
          backgroundImage: 'linear-gradient(180deg, #4aa3c4 0%, #2f7fa0 100%)',
          color: '#062433',
        },
        outlined: {
          '&:hover': {
            backgroundColor: 'rgba(94, 179, 212, 0.1)',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease',
          '&:hover': {
            transform: 'scale(1.08)',
          },
          '&:active': {
            transform: 'scale(0.94)',
          },
          '&.Mui-disabled': {
            transform: 'none',
          },
        },
      },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid rgba(148, 180, 198, 0.14)',
        },
      },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: '1px solid rgba(148, 180, 198, 0.14)',
          boxShadow: '0 12px 30px rgba(0, 0, 0, 0.28)',
          backgroundImage: 'none',
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: 'small' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(19, 34, 48, 0.9)',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontWeight: 600,
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          backgroundColor: 'rgba(94, 179, 212, 0.08)',
        },
      },
    },
  },
})

/** @deprecated Prefer lightTheme — kept for existing imports */
export const balbodhiniTheme = lightTheme
