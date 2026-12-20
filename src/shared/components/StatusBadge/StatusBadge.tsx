import { Box, type ChipProps } from '@mui/material';
import { CONTROL_RADIUS } from '../../../core/constants/themeConstants';

interface StatusBadgeProps {
  label: string;
  /** Palette colour, e.g. from BADGE_COLORS. 'default' is grey. */
  color?: ChipProps['color'];
}

/** Status label: thin border and text in the status colour, square corners like the other controls. */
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
        // Grey uses the same border colour as the outlined inputs.
        borderColor: tone ? `${tone}.main` : 'rgba(var(--mui-palette-common-onBackgroundChannel) / 0.23)',
      }}
    >
      {label}
    </Box>
  );
}
