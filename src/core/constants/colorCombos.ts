/**
 * Complete colour combinations of the app. Choose one with COLOR_COMBO in themeConstants.
 * brand: buttons, links, selected items (brandTop is the lighter top of the glossy button).
 * menu: the main menu, the same in light and dark mode. soft: table and group headings, hover.
 */
export const COLOR_COMBOS = {
  /** Navy menu, purple buttons. */
  navyPurple: {
    brand: '#5b5bf0',
    brandTop: '#7c7cff',
    menu: { background: '#12203a', icon: '#a3b2c9', active: '#2b3d60', knob: '#48608c' },
    light: { background: '#ffffff', soft: '#f5f7fa', text: '#0f1b2d', textSoft: '#526077', line: '#e4e9f0' },
    dark: { background: '#161d29', soft: '#1e2736', text: '#e8ecf3', textSoft: '#9eabbf', line: '#2a3547' },
  },
  /** Graphite menu, blue buttons. */
  graphiteBlue: {
    brand: '#2563eb',
    brandTop: '#4f86f7',
    menu: { background: '#1f2328', icon: '#a9b1bb', active: '#3a4149', knob: '#59626d' },
    light: { background: '#ffffff', soft: '#f6f7f8', text: '#1b1f24', textSoft: '#57606a', line: '#e3e6e9' },
    dark: { background: '#1a1d21', soft: '#23272c', text: '#e9ecef', textSoft: '#a3abb4', line: '#31363d' },
  },
  /** Deep green menu, teal buttons. */
  forestTeal: {
    brand: '#0f766e',
    brandTop: '#2a968d',
    menu: { background: '#12302c', icon: '#9dbdb6', active: '#235049', knob: '#3a7168' },
    light: { background: '#ffffff', soft: '#f4f8f7', text: '#12211f', textSoft: '#50635f', line: '#dfe8e6' },
    dark: { background: '#141d1c', soft: '#1c2827', text: '#e6eeec', textSoft: '#9db0ac', line: '#293836' },
  },
  /** Dark brown menu, copper buttons, warm greys. */
  espressoCopper: {
    brand: '#a8511f',
    brandTop: '#c4703c',
    menu: { background: '#2a211d', icon: '#c2b2a8', active: '#4f3f36', knob: '#75604f' },
    light: { background: '#ffffff', soft: '#faf8f5', text: '#2a221d', textSoft: '#6b5d53', line: '#ebe5de' },
    dark: { background: '#1d1917', soft: '#282320', text: '#f1ece7', textSoft: '#b5a89d', line: '#3a332e' },
  },
} as const;
