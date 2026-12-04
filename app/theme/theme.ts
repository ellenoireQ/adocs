'use client';

import { createTheme, ThemeOptions } from '@mui/material/styles';

const getSharedTheme = (): ThemeOptions => ({
  typography: {
    fontFamily: [
      '-apple-system',
      'BlinkMacSystemFont',
      '"Segoe UI"',
      'Roboto',
      '"Helvetica Neue"',
      'Arial',
      'sans-serif',
    ].join(','),
    fontSize: 14,
    h1: {
      fontSize: '2rem',
      fontWeight: 600,
      lineHeight: 1.25,
      letterSpacing: '-0.035em',
    },
    h2: {
      fontSize: '1.75rem',
      fontWeight: 600,
      lineHeight: 1.3,
      letterSpacing: '-0.025em',
    },
    h3: {
      fontSize: '1.5rem',
      fontWeight: 600,
      lineHeight: 1.4,
      letterSpacing: '-0.02em',
    },
    h4: {
      fontSize: '1.25rem',
      fontWeight: 600,
      lineHeight: 1.4,
    },
    h5: {
      fontSize: '1.125rem',
      fontWeight: 600,
      lineHeight: 1.45,
    },
    h6: {
      fontSize: '1rem',
      fontWeight: 600,
      lineHeight: 1.45,
    },
    button: {
      fontWeight: 500,
      textTransform: 'none',
    },
  },
  shape: {
    borderRadius: 8,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          minHeight: 36,
          borderRadius: 8,
          boxShadow: 'none',
        },
        contained: {
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          boxShadow: 'none',
          borderBottom: '1px solid',
        },
      },
    },
    MuiToolbar: {
      styleOverrides: {
        root: {
          minHeight: '56px',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          fontSize: '0.75rem',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
        },
      },
    },
  },
});

export const lightTheme = createTheme({
  ...getSharedTheme(),
  palette: {
    mode: 'light',
    primary: {
      main: '#171717',
      light: '#404040',
      dark: '#000000',
      contrastText: '#fff',
    },
    secondary: {
      main: '#737373',
      light: '#a3a3a3',
      dark: '#525252',
      contrastText: '#fff',
    },
    background: {
      default: '#f4f4f4',
      paper: '#ffffff',
    },
    text: {
      primary: '#171717',
      secondary: '#666666',
    },
    divider: '#dedede',
    error: { main: '#404040', light: '#f2f2f2', dark: '#171717', contrastText: '#ffffff' },
    warning: { main: '#404040', light: '#f2f2f2', dark: '#171717', contrastText: '#ffffff' },
    info: { main: '#404040', light: '#f2f2f2', dark: '#171717', contrastText: '#ffffff' },
    success: { main: '#404040', light: '#f2f2f2', dark: '#171717', contrastText: '#ffffff' },
    action: {
      hover: 'rgba(0, 0, 0, 0.04)',
      selected: 'rgba(0, 0, 0, 0.08)',
    },
  },
});

export const darkTheme = createTheme({
  ...getSharedTheme(),
  palette: {
    mode: 'dark',
    primary: {
      main: '#f5f5f5',
      light: '#ffffff',
      dark: '#d4d4d4',
      contrastText: '#171717',
    },
    secondary: {
      main: '#a3a3a3',
      light: '#d4d4d4',
      dark: '#737373',
      contrastText: '#171717',
    },
    background: {
      default: '#111111',
      paper: '#1a1a1a',
    },
    text: {
      primary: '#f5f5f5',
      secondary: '#a3a3a3',
    },
    divider: '#303030',
    error: { main: '#d4d4d4', light: '#303030', dark: '#ffffff', contrastText: '#111111' },
    warning: { main: '#d4d4d4', light: '#303030', dark: '#ffffff', contrastText: '#111111' },
    info: { main: '#d4d4d4', light: '#303030', dark: '#ffffff', contrastText: '#111111' },
    success: { main: '#d4d4d4', light: '#303030', dark: '#ffffff', contrastText: '#111111' },
    action: {
      hover: 'rgba(255, 255, 255, 0.06)',
      selected: 'rgba(255, 255, 255, 0.12)',
    },
  },
});
