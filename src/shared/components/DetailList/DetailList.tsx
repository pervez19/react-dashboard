import type { ReactNode } from 'react';
import { Grid, Typography } from '@mui/material';

export interface DetailItem {
  label: string;
  value: ReactNode;
  /** Use the full width (long text like a description). */
  wide?: boolean;
}

/** Read-only label / value pairs for details pages. Empty values show a dash. */
export function DetailList({ items }: { items: DetailItem[] }) {
  return (
    <Grid container rowSpacing={1.5} columnSpacing={2} component="dl" sx={{ m: 0 }}>
      {items.map((item) => (
        <Grid key={item.label} size={item.wide ? 12 : { xs: 12, sm: 6, md: 3 }}>
          <Typography component="dt" variant="caption" color="text.secondary">{item.label}</Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
            {item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}
          </Typography>
        </Grid>
      ))}
    </Grid>
  );
}
