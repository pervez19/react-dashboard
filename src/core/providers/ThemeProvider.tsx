import type { ReactNode } from 'react';
import { Box, CssBaseline, ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import RemoveIcon from '@mui/icons-material/Remove';
import { APP_COLORS, CONTROL_HEIGHT, CONTROL_RADIUS, BUTTON_GRADIENT, BUTTON_SHADOW, CARD_SHADOW, INPUT_GRADIENT, INPUT_SHADOW, POPUP_SHADOW, BUTTON_HOVER_FILTER, INPUT_FOCUS_BORDER_WIDTH, PRESS_TRANSLATE, PRESSED_SHADOW, SOFT_PRESSED_SHADOW, SOFT_RAISED_SHADOW, raisedGradient, raisedShadow, USE_GLOSSY_THEME, GLOSS_OVERLAY, NEUTRAL_RAISED_SHADOW, TEXT_SHADOW_LIGHT, TEXT_SHADOW_DARK, BUTTON_TEXT_SHADOW } from '../constants/themeConstants';

// 13px text is about 19px tall; the rest of the input height is split above and below it.
const INPUT_PADDING_Y = (CONTROL_HEIGHT - 19) / 2;

/** Glossy checkbox: an input-style box when empty, a glossy purple button when ticked (glossy theme only). */
function GlossyCheckbox({ mark }: { mark?: ReactNode }) {
  return (
    <Box
      component="span"
      sx={{
        width: 16, height: 16, m: '2px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', '& svg': { fontSize: 14 },
        ...(mark
          ? { backgroundImage: BUTTON_GRADIENT, boxShadow: BUTTON_SHADOW }
          : { border: 1, borderColor: 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.3)', backgroundImage: INPUT_GRADIENT, boxShadow: INPUT_SHADOW }),
      }}
    >
      {mark}
    </Box>
  );
}

/** The switch slides and fades at the same speed; no movement for people who turned animations off. */
const switchTransition = (property: string) => ({
  transition: `${property} 250ms cubic-bezier(0.4, 0, 0.2, 1)`,
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
});

/** Hands the app's colours to MUI. `default` and `paper` are the same on purpose: one background for pages and cards. */
const toPalette = (colors: typeof APP_COLORS.light | typeof APP_COLORS.dark) => ({
  primary: { main: colors.brand },
  secondary: { main: colors.accent },
  background: { default: colors.background, paper: colors.background },
  text: { primary: colors.text, secondary: colors.textSoft },
  divider: colors.line,
  action: { hover: colors.backgroundSoft, selected: colors.backgroundSelected },
});

// Material Design 3-ish defaults; light/dark follow the OS and can be toggled (theme switch in the SideMenu).
const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: toPalette(APP_COLORS.light) },
    dark: { palette: toPalette(APP_COLORS.dark) },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter Variable", "Inter", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    // All normal text gets the soft glossy highlight (light and dark mode versions).
    MuiCssBaseline: {
      styleOverrides: (theme) => ({
        body: { textShadow: TEXT_SHADOW_LIGHT, ...theme.applyStyles('dark', { textShadow: TEXT_SHADOW_DARK }) },
      }),
    },
    MuiButton: {
      defaultProps: { disableElevation: true, size: 'small' },
      styleOverrides: {
        // Every button sinks 1px when pressed.
        root: { borderRadius: CONTROL_RADIUS, '&:active': { translate: PRESS_TRANSLATE } },
        // Raised, glossy look. Built from MUI's own --variant-containedBg, so it follows the colour (primary/error) and hover shade.
        contained: {
          backgroundImage: raisedGradient('var(--variant-containedBg)'),
          textShadow: BUTTON_TEXT_SHADOW,
          boxShadow: raisedShadow('var(--variant-containedBg)'),
          '&:active': { boxShadow: PRESSED_SHADOW },
          '&.Mui-disabled': { backgroundImage: 'none', boxShadow: 'none' },
        },
        // Primary uses the exact designed purple (same in light and dark mode); other colours (Danger) keep the derived look above.
        containedPrimary: {
          backgroundImage: BUTTON_GRADIENT,
          boxShadow: BUTTON_SHADOW,
          '&:hover': { filter: BUTTON_HOVER_FILTER },
          '&:active': { boxShadow: PRESSED_SHADOW },
          '&.Mui-disabled': { backgroundImage: 'none', boxShadow: 'none' },
        },
        // Same family, lighter touch: a top highlight and a small drop shadow.
        outlined: {
          boxShadow: SOFT_RAISED_SHADOW,
          '&:active': { boxShadow: SOFT_PRESSED_SHADOW },
          '&.Mui-disabled': { boxShadow: 'none' },
        },
        // Text buttons (Retry, Clear filters, bulk actions...): flat at rest, glossy like the inputs on hover.
        text: {
          '&:hover': { backgroundImage: INPUT_GRADIENT, boxShadow: INPUT_SHADOW },
          '&:active': { boxShadow: SOFT_PRESSED_SHADOW },
        },
        // Same height as the small inputs; 16px icons sit centred next to 13px text.
        sizeSmall: { minHeight: CONTROL_HEIGHT, padding: '4px 12px', fontSize: 13, lineHeight: 1.5 },
        startIcon: { marginRight: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
        endIcon: { marginLeft: 6, '& > *:nth-of-type(1)': { fontSize: 16 } },
      },
    },
    MuiIconButton: { defaultProps: { size: 'small' }, styleOverrides: { root: { borderRadius: CONTROL_RADIUS } } },
    MuiChip: { defaultProps: { size: 'small' } },
    // Table row / select-all checkboxes. Off: MUI's normal checkbox.
    MuiCheckbox: USE_GLOSSY_THEME
      ? {
          defaultProps: {
            icon: <GlossyCheckbox />,
            checkedIcon: <GlossyCheckbox mark={<CheckIcon />} />,
            indeterminateIcon: <GlossyCheckbox mark={<RemoveIcon />} />,
          },
          styleOverrides: { root: { '&.Mui-disabled': { opacity: 0.5 } } },
        }
      : {},
    // Same look as the primary button when on. Off: MUI's normal switch.
    MuiSwitch: USE_GLOSSY_THEME
      ? {
          defaultProps: { disableRipple: true },
          styleOverrides: {
            root: { width: 36, height: 20, padding: 0, overflow: 'visible' },
            thumb: { width: 16, height: 16, backgroundColor: '#fff', boxShadow: '0 1px 2px #0006' },
            track: {
              position: 'relative',
              ...switchTransition('background-color'),
              borderRadius: 10,
              opacity: 1,
              backgroundColor: 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.45)',
              boxShadow: SOFT_PRESSED_SHADOW,
              // The "on" look is its own layer that fades in, because a gradient itself cannot be animated.
              '&::before': {
                content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit', opacity: 0,
                backgroundImage: BUTTON_GRADIENT, boxShadow: BUTTON_SHADOW, ...switchTransition('opacity'),
              },
            },
            switchBase: {
              ...switchTransition('transform'),
              padding: 2,
              '&:hover, &.Mui-checked:hover': { backgroundColor: 'transparent' },
              '&.Mui-checked': { transform: 'translateX(16px)' },
              '&.Mui-checked + .MuiSwitch-track': { opacity: 1, '&::before': { opacity: 1 } },
              '&.Mui-focusVisible + .MuiSwitch-track': { outline: '2px solid var(--mui-palette-primary-main)', outlineOffset: 2 },
              '&.Mui-disabled + .MuiSwitch-track': { opacity: 0.45, boxShadow: 'none', '&::before': { boxShadow: 'none' } },
            },
          },
        }
      : {},
    MuiPaginationItem: {
      styleOverrides: {
        rounded: { borderRadius: CONTROL_RADIUS },
        // Current page in the report footer: glossy, but keeps MUI's own colours.
        root: { '&.Mui-selected': { backgroundImage: GLOSS_OVERLAY, boxShadow: NEUTRAL_RAISED_SHADOW } },
      },
    },
    MuiMenuItem: { defaultProps: { dense: true } },
    MuiPaper: { styleOverrides: { outlined: { borderColor: 'var(--mui-palette-divider)', boxShadow: CARD_SHADOW } } },
    // Dropdown lists (Select, Menu) and the Autocomplete list.
    MuiPopover: { styleOverrides: { paper: { boxShadow: POPUP_SHADOW } } },
    MuiAutocomplete: { styleOverrides: { paper: { boxShadow: POPUP_SHADOW } } },
    MuiTextField: { defaultProps: { fullWidth: true, margin: 'dense', size: 'small' } },
    // Small inputs: padding (not a fixed height) sets CONTROL_HEIGHT, so text, icons and labels stay vertically centred.
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: CONTROL_RADIUS,
          backgroundImage: INPUT_GRADIENT,
          boxShadow: INPUT_SHADOW,
          // Focused: thin 1px purple border, same as an open filter button (MUI default is a thick 2px one).
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: INPUT_FOCUS_BORDER_WIDTH },
          '&.Mui-disabled': { backgroundImage: 'none', boxShadow: 'none' },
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
