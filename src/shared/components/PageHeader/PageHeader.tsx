import type { ReactNode } from 'react';
import { Stack, Typography } from '@mui/material';
import { BackButton } from '../BackButton/BackButton';
import { GLOSSY_TEXT } from '../../../core/constants/themeConstants';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a "Back" link to this path above the title. */
  backTo?: string;
  backLabel?: string;
  /** Buttons on the right, e.g. Edit / Delete. */
  actions?: ReactNode;
}

/**
 * Page title (the page's h1) with an optional back link and action buttons.
 * With a back link, the actions sit up on its row (top right); otherwise beside the title.
 */
export function PageHeader({ title, subtitle, backTo, backLabel = 'Back', actions }: PageHeaderProps) {
  const actionButtons = actions && <Stack direction="row" spacing={1}>{actions}</Stack>;
  return (
    <Stack spacing={1}>
      {backTo && (
        <Stack direction="row" spacing={2} justifyContent="space-between" alignItems="center">
          <BackButton to={backTo} label={backLabel} />
          {actionButtons}
        </Stack>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <div>
          <Typography variant="h5" component="h1" fontWeight={700} sx={{ ...GLOSSY_TEXT, fontSize: 18 }}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{subtitle}</Typography>}
        </div>
        {!backTo && actionButtons}
      </Stack>
    </Stack>
  );
}
