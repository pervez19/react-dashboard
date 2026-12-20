import type { ReactNode } from 'react';
import { CssBaseline, ThemeProvider as MuiThemeProvider, createTheme, lighten } from '@mui/material';
import { BRAND_COLOR, CONTROL_HEIGHT, CONTROL_RADIUS } from '../constants/themeConstants';

// 13px text is about 19px tall; the rest of the input height is split above and below it.
const INPUT_PADDING_Y = (CONTROL_HEIGHT - 19) / 2;

// Material Design 3-ish defaults; light/dark follow the OS and can be toggled (theme switch in the SideMenu).
const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        primary: { main: BRAND_COLOR },
        secondary: { main: '#00897b' },
        background: { default: '#f4f6fb', paper: '#ffffff' },
        text: { primary: '#172036', secondary: '#5b6478' },
        divider: '#e4e8f0',
      },
    },
    dark: {
      palette: {
        // Lighter shade so it reads on the dark background.
        primary: { main: lighten(BRAND_COLOR, 0.4) },
        secondary: { main: '#4db6ac' },
        background: { default: '#0e1320', paper: '#161d2e' },
        divider: '#263049',
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter Variable", "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true, size: 'small' },
      styleOverrides: {
        root: { borderRadius: CONTROL_RADIUS },
        // Same height as the small inputs; 16px icons sit centred next to 13px text.
        sizeSmall: { minHeight: CONTROL_HEIGHT, padding: '4px 12px', fontSize: 13, lineHeight: 1.5 },
        startIcon: { marginRight: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
        endIcon: { marginLeft: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
      },
    },
    MuiIconButton: { defaultProps: { size: 'small' }, styleOverrides: { root: { borderRadius: CONTROL_RADIUS } } },
    MuiChip: { defaultProps: { size: 'small' } },
    MuiPaginationItem: { styleOverrides: { rounded: { borderRadius: CONTROL_RADIUS } } },
    MuiMenuItem: { defaultProps: { dense: true } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: 'var(--mui-palette-divider)' } } },
    MuiTextField: { defaultProps: { fullWidth: true, margin: 'dense', size: 'small' } },
    // Small inputs: padding (not a fixed height) sets CONTROL_HEIGHT, so text, icons and labels stay vertically centred.
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: CONTROL_RADIUS,
          // Fixed height (like the date-range filter), so dropdowns can't end up taller than text inputs.
          '&.MuiInputBase-sizeSmall:not(.MuiInputBase-multiline)': { height: CONTROL_HEIGHT },
        },
        inputSizeSmall: { paddingTop: INPUT_PADDING_Y, paddingBottom: INPUT_PADDING_Y, fontSize: 13 },
      },
    },
    MuiInputLabel: {
      styleOverrides: { sizeSmall: { fontSize: 13, '&:not(.MuiInputLabel-shrink)': { transform: `translate(14px, ${INPUT_PADDING_Y + 0.5}px) scale(1)` } } },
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
