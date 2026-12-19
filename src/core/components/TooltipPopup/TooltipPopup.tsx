import type { ReactElement, ReactNode } from 'react';
import { Tooltip, type TooltipProps } from '@mui/material';
import { CONTROL_RADIUS } from '../../constants/themeConstants';

interface TooltipPopupProps {
  content: ReactNode;
  /** Must be a focusable element so keyboard users can see the tooltip too. */
  children: ReactElement;
  placement?: TooltipProps['placement'];
  /** Default true. */
  arrow?: boolean;
}

const TOOLTIP_BG = '#222222';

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
            bgcolor: TOOLTIP_BG,
            color: '#fff',
            fontSize: 12.5,
            fontWeight: 500,
            px: 1.25,
            py: 0.75,
            borderRadius: CONTROL_RADIUS,
            boxShadow: '0 4px 14px rgba(16, 26, 54, 0.25)',
          },
        },
        arrow: { sx: { color: TOOLTIP_BG } },
      }}
    >
      {children}
    </Tooltip>
  );
}
