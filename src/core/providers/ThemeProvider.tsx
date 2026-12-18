import type { ReactNode } from 'react';
import { CssBaseline, ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material';

// Material Design 3-ish defaults; light/dark follow the OS and can be toggled (theme switch in the SideMenu).
const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#2557d6' },
        secondary: { main: '#00897b' },
        background: { default: '#f4f6fb', paper: '#ffffff' },
        text: { primary: '#172036', secondary: '#5b6478' },
        divider: '#e4e8f0',
      },
    },
    dark: {
      palette: {
        primary: { main: '#7aa2ff' },
        secondary: { main: '#4db6ac' },
        background: { default: '#0e1320', paper: '#161d2e' },
        divider: '#263049',
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true, size: 'small' },
      styleOverrides: {
        // 32px, the same height as the small inputs; 16px icons sit centred next to 13px text.
        sizeSmall: { minHeight: 32, padding: '4px 12px', fontSize: 13, lineHeight: 1.5 },
        startIcon: { marginRight: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
        endIcon: { marginLeft: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
      },
    },
    MuiIconButton: { defaultProps: { size: 'small' } },
    MuiChip: { defaultProps: { size: 'small' } },
    MuiMenuItem: { defaultProps: { dense: true } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: 'var(--mui-palette-divider)' } } },
    MuiTextField: { defaultProps: { fullWidth: true, margin: 'dense', size: 'small' } },
    // Small inputs: padding (not a fixed height) sets the 32px, so text, icons and labels stay vertically centred.
    MuiOutlinedInput: { styleOverrides: { inputSizeSmall: { paddingTop: 6.5, paddingBottom: 6.5, fontSize: 13 } } },
    MuiInputLabel: {
      styleOverrides: { sizeSmall: { fontSize: 13, '&:not(.MuiInputLabel-shrink)': { transform: 'translate(14px, 7px) scale(1)' } } },
    },
    MuiInputAdornment: { styleOverrides: { root: { color: 'var(--mui-palette-text-secondary)', '& svg': { fontSize: 18 } } } },
  },
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline enableColorScheme />
      {children}
    </MuiThemeProvider>
  );
}
