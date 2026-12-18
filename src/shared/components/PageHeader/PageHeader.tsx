import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Link, Stack, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Shows a "Back" link to this path above the title. */
  backTo?: string;
  backLabel?: string;
  /** Buttons on the right, e.g. Edit / Delete. */
  actions?: ReactNode;
}

/** Page title (the page's h1) with an optional back link and action buttons. */
export function PageHeader({ title, subtitle, backTo, backLabel = 'Back', actions }: PageHeaderProps) {
  return (
    <Stack spacing={1}>
      {backTo && (
        <Link component={RouterLink} to={backTo} underline="hover" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, width: 'fit-content' }}>
          <ArrowBackIcon fontSize="small" aria-hidden /> {backLabel}
        </Link>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="space-between" alignItems={{ sm: 'center' }}>
        <div>
          <Typography variant="h5" component="h1" fontWeight={700} sx={{ fontSize: 18 }}>{title}</Typography>
          {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>{subtitle}</Typography>}
        </div>
        {actions && <Stack direction="row" spacing={1}>{actions}</Stack>}
      </Stack>
    </Stack>
  );
}
