import type { ReactNode } from 'react';
import { Box, Grid, Typography } from '@mui/material';

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Small grey icon before the label. */
  icon?: ReactNode;
  /** Use the full width (long text like a description). */
  wide?: boolean;
}

const ICON_SIZE = 16;
const ICON_GAP = 8;

/** Read-only label / value pairs for details pages: icon + small uppercase label, bolder value below. Empty values show a dash. */
export function DetailList({ items }: { items: DetailItem[] }) {
  const hasIcons = items.some((item) => item.icon);
  return (
    <Grid container rowSpacing={2} columnSpacing={3} component="dl" sx={{ m: 0 }}>
      {items.map((item) => (
        <Grid key={item.label} size={item.wide ? 12 : { xs: 12, sm: 6, md: 3 }}>
          <Typography
            component="dt"
            sx={{
              display: 'flex', alignItems: 'center', gap: `${ICON_GAP}px`,
              fontSize: 11, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'text.secondary',
            }}
          >
            {item.icon && <Box component="span" aria-hidden sx={{ display: 'flex', fontSize: ICON_SIZE }}>{item.icon}</Box>}
            {item.label}
          </Typography>
          <Typography
            component="dd"
            variant="body2"
            // Indented so the value lines up with the label text, not the icon.
            sx={{ m: 0, mt: 0.5, pl: hasIcons ? `${ICON_SIZE + ICON_GAP}px` : 0, fontWeight: 500, whiteSpace: 'pre-line', wordBreak: 'break-word' }}
          >
            {item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}
          </Typography>
        </Grid>
      ))}
    </Grid>
  );
}
