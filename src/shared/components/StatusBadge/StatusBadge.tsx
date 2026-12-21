import { Box, type ChipProps } from '@mui/material';
import { CONTROL_RADIUS, STATUS_SHADOW, statusGradient } from '../../../core/constants/themeConstants';

interface StatusBadgeProps {
  label: string;
  /** Palette colour, e.g. from BADGE_COLORS. 'default' is grey. */
  color?: ChipProps['color'];
}

/** Status label: thin border, text and a light tint in the status colour, with the same raised look as the buttons. */
export function StatusBadge({ label, color = 'default' }: StatusBadgeProps) {
  const tone = color === 'default' ? null : color;
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 22,
        px: 1,
        border: 1,
        borderRadius: CONTROL_RADIUS,
        fontSize: 12,
        fontWeight: 500,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        color: tone ? `${tone}.main` : 'text.secondary',
        backgroundImage: statusGradient(tone ? `var(--mui-palette-${tone}-main)` : 'var(--mui-palette-text-secondary)'),
        boxShadow: STATUS_SHADOW,
        // Grey uses the same border colour as the outlined inputs.
        borderColor: tone ? `${tone}.main` : 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.23)',
      }}
    >
      {label}
    </Box>
  );
}
