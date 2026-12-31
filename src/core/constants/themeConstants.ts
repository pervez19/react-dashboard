import { alpha, lighten } from '@mui/material/styles';
import { ButtonType } from '../enums/ButtonTypeEnum';
import { COLOR_COMBOS } from './colorCombos';

/**
 * The app's look in one place. Change a value here and every button, input, select, filter and tooltip follows.
 */

/**
 * Glossy theme on/off. true: purple brand, glossy raised buttons, inputs, filters, status badges and row actions.
 * false: the original flat blue look. Everything below follows this one flag; no component needs changing.
 */
export const USE_GLOSSY_THEME = true;

/** The app's colours: 'navyPurple', 'graphiteBlue', 'forestTeal' or 'espressoCopper' (see colorCombos). */
const COLOR_COMBO: keyof typeof COLOR_COMBOS = 'graphiteBlue';
const COMBO = COLOR_COMBOS[COLOR_COMBO];

/** The value when the glossy theme is on; otherwise undefined, so MUI / the component keeps its normal style. */
const glossy = <T,>(value: T) => (USE_GLOSSY_THEME ? value : undefined);

/** Buttons, links, focus rings, selected states. Dark mode uses a lighter shade of it automatically. */
export const BRAND_COLOR = USE_GLOSSY_THEME ? COMBO.brand : '#2557d6';
/** The brand colour on dark backgrounds: a lighter shade, so it stays readable. */
const BRAND_COLOR_ON_DARK = lighten(BRAND_COLOR, 0.4);

/** All background, text and line colours of the app, from the chosen COLOR_COMBO. */
export const APP_COLORS = {
  light: {
    brand: BRAND_COLOR,
    accent: '#00897b',
    /** Pages, submenu, reports, cards, dropdowns and dialogs. */
    background: COMBO.light.background,
    /** Table headings, group headings, and rows and menu items under the mouse. */
    backgroundSoft: COMBO.light.soft,
    /** The current menu item and selected rows. */
    backgroundSelected: alpha(BRAND_COLOR, 0.07),
    text: COMBO.light.text,
    textSoft: COMBO.light.textSoft,
    line: COMBO.light.line,
  },
  dark: {
    brand: BRAND_COLOR_ON_DARK,
    accent: '#4db6ac',
    background: COMBO.dark.background,
    backgroundSoft: COMBO.dark.soft,
    backgroundSelected: alpha(BRAND_COLOR_ON_DARK, 0.16),
    text: COMBO.dark.text,
    textSoft: COMBO.dark.textSoft,
    line: COMBO.dark.line,
  },
} as const;

/** Glossy "raised" fill for filled buttons (Danger): lighter on top, the colour at the bottom. */
export const raisedGradient = (color: string) => glossy(`linear-gradient(color-mix(in srgb, ${color}, #fff 20%), ${color})`);

/** Top highlight, bottom edge, tight shadow and a soft glow in the button's own colour. */
export const raisedShadow = (color: string) =>
  glossy(`inset 0 1px 0 #ffffff59, inset 0 -2px 0 #0003, 0 1px 2px #0006, 0 8px 24px -6px color-mix(in srgb, ${color} 60%, transparent)`);

/** Primary button, exactly as designed. */
export const BUTTON_GRADIENT = glossy(`linear-gradient(${COMBO.brandTop}, ${COMBO.brand})`);
export const BUTTON_SHADOW = glossy(`inset 0 1px 0 #ffffff59, inset 0 -2px 0 #0003, 0 1px 2px #0006, 0 8px 24px -6px ${BRAND_COLOR}99`);
/** The gradient covers MUI's hover colour, so the primary button darkens a touch instead. */
export const BUTTON_HOVER_FILTER = glossy('brightness(0.95)');

/** Pressed: sinks in (moves down 1px). */
export const PRESSED_SHADOW = glossy('inset 0 2px 4px #0004');
export const PRESS_TRANSLATE = glossy('0 1px');

/** Light version for outlined buttons and toolbar icon buttons: top highlight + small drop shadow. */
export const SOFT_RAISED_SHADOW = glossy('inset 0 1px 0 #ffffff59, 0 1px 2px #0002');
export const SOFT_PRESSED_SHADOW = glossy('inset 0 2px 4px #0002');

/**
 * Light version of the button design for inputs, search, selects, filter dropdowns and toolbar icons:
 * same layers (top highlight, bottom edge, tight shadow, purple glow), but a near-white gradient so text stays readable.
 * Built on the paper colour, so it works in light and dark mode.
 */
export const INPUT_GRADIENT = glossy(`linear-gradient(var(--mui-palette-background-paper), color-mix(in srgb, var(--mui-palette-background-paper), ${BRAND_COLOR} 5%))`);
export const INPUT_SHADOW = glossy(`inset 0 1px 0 #ffffff59, inset 0 -2px 0 #0000000d, 0 1px 2px #0000001f, 0 8px 24px -6px ${BRAND_COLOR}1f`);
/** Focused input border: thin 1px like an open filter button (MUI default is 2px). */
export const INPUT_FOCUS_BORDER_WIDTH = glossy(1);

/** Status badge in its own colour (pass a CSS colour or var): tinted gradient + the button's highlight and edge. */
export const statusGradient = (color: string) =>
  glossy(`linear-gradient(color-mix(in srgb, ${color} 6%, transparent), color-mix(in srgb, ${color} 18%, transparent))`);
export const STATUS_SHADOW = glossy('inset 0 1px 0 #ffffff59, inset 0 -1px 0 #0000001a, 0 1px 2px #0000001f');

/** Cards / page boxes (outlined Paper): top highlight, faint edge and a soft purple glow. */
export const CARD_SHADOW = glossy(`inset 0 1px 0 #ffffff59, 0 1px 2px #0000000d, 0 8px 24px -12px ${BRAND_COLOR}33`);

/** Dropdown lists, menus, popovers. */
export const POPUP_SHADOW = glossy(`0 1px 2px #0002, 0 12px 32px -8px ${BRAND_COLOR}4d`);

/**
 * All normal text: a soft 1px highlight under the letters, the "embossed" glossy feel.
 * Gradient fill is kept to headings: on small body text it would hurt readability and hide status / error colours.
 */
export const TEXT_SHADOW_LIGHT = glossy('0 1px 0 #ffffffb3');
export const TEXT_SHADOW_DARK = glossy('0 1px 0 #00000066');
/** White text on the glossy buttons: a slight dark edge above, like the button design. */
export const BUTTON_TEXT_SHADOW = glossy('0 -1px 0 #00000033');

/**
 * Glossy title text (report and page titles) in the text's OWN colour: a lighter shine on top, the normal colour below.
 * Built from currentColor, so the colour never changes.
 */
export const GLOSSY_TEXT = glossy({
  backgroundImage: 'linear-gradient(color-mix(in srgb, currentColor, #fff 45%), currentColor 70%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  WebkitTextFillColor: 'transparent',
  textShadow: 'none',
});

/** Glossy shine over an element's own background colour (no colour change): light on top, clear at the bottom. */
export const GLOSS_OVERLAY = glossy('linear-gradient(#ffffff59, #ffffff00)');
/** The button's highlight, bottom edge and tight shadow, without the purple glow. */
export const NEUTRAL_RAISED_SHADOW = glossy('inset 0 1px 0 #ffffff59, inset 0 -2px 0 #0000001a, 0 1px 2px #0000002e');

/** Cancel buttons and text row actions: outlined in the glossy theme, plain text otherwise. */
export const SOFT_BUTTON_TYPE = USE_GLOSSY_THEME ? ButtonType.SECONDARY : ButtonType.TEXT;

/** Left side menu colours, the same in light and dark mode. */
export const SIDE_MENU_COLORS = {
  background: COMBO.menu.background,
  divider: 'rgba(255, 255, 255, 0.14)',
  icon: COMBO.menu.icon,
  iconActive: '#ffffff',
  hover: 'rgba(255, 255, 255, 0.08)',
  /** Current page and the avatar. */
  active: COMBO.menu.active,
  toggleTrack: 'rgba(255, 255, 255, 0.12)',
  toggleKnob: COMBO.menu.knob,
} as const;

export const TOOLTIP_COLORS = {
  background: COMBO.menu.background,
  text: '#ffffff',
  shadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
} as const;

/** Corner radius of buttons, icon buttons, inputs, selects, filters and tooltips. */
export const CONTROL_RADIUS = '6px';

/**
 * Height (px) of inputs (text, select, date, search, filters), buttons and toolbar icon buttons,
 * so controls in one row line up. Icon buttons inside table rows stay small.
 */
export const CONTROL_HEIGHT = 32;
