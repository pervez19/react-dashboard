import type { ReactElement, ReactNode } from 'react';
import { Tooltip, type TooltipProps } from '@mui/material';
import { CONTROL_RADIUS, TOOLTIP_COLORS } from '../../constants/themeConstants';

interface TooltipPopupProps {
  content: ReactNode;
  /** Must be a focusable element so keyboard users can see the tooltip too. */
  children: ReactElement;
  placement?: TooltipProps['placement'];
  /** Default true. */
  arrow?: boolean;
}

/** The app's tooltip: dark box with an arrow (side menu, table row actions). */
export function TooltipPopup({ content, children, placement = 'top', arrow = true }: TooltipPopupProps) {
  return (
    <Tooltip
      title={content}
      placement={placement}
      arrow={arrow}
      enterTouchDelay={300}
      slotProps={{
        // Without the arrow, keep the same gap from the trigger.
        popper: arrow ? undefined : { modifiers: [{ name: 'offset', options: { offset: [0, 8] } }] },
        tooltip: {
          sx: {
            bgcolor: TOOLTIP_COLORS.background,
            color: TOOLTIP_COLORS.text,
            fontSize: 12.5,
            fontWeight: 500,
            px: 1.25,
            py: 0.75,
            borderRadius: CONTROL_RADIUS,
            boxShadow: TOOLTIP_COLORS.shadow,
          },
        },
        arrow: { sx: { color: TOOLTIP_COLORS.background } },
      }}
    >
      {children}
    </Tooltip>
  );
}
