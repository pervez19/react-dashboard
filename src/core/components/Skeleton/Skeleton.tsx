import type { ReactNode } from 'react';
import { Box, Grid, Paper, Skeleton as MuiSkeleton, type SkeletonProps, type SxProps, type Theme } from '@mui/material';
import { PAGE_PADDING } from '../../constants/appConstants';

/** Grey placeholder with a shimmer ("wave") running across it. */
export function Skeleton(props: SkeletonProps) {
  return <MuiSkeleton animation="wave" {...props} />;
}

/** One "Loading" announcement for screen readers around a group of placeholders. */
export function Loading({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
  return (
    <Box role="status" aria-busy="true" aria-label="Loading" sx={sx}>
      {children}
    </Box>
  );
}

/** A few text lines, e.g. a dashboard section that is loading. */
export function LinesSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <Loading>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" height={28} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </Loading>
  );
}

/** Page title and a card of label / value fields: details and form pages, and pages still being downloaded. */
export function ContentSkeleton() {
  return (
    <Loading>
      <Skeleton variant="text" width={200} height={30} />
      <Skeleton variant="text" width={120} height={20} sx={{ mb: 2 }} />
      <Paper variant="outlined" sx={{ p: 2 }}>
        <Grid container rowSpacing={2} columnSpacing={2}>
          {Array.from({ length: 8 }, (_, i) => (
            <Grid key={i} size={{ xs: 12, sm: 6, md: 3 }}>
              <Skeleton variant="text" width="40%" height={16} />
              <Skeleton variant="text" width="75%" height={22} />
            </Grid>
          ))}
        </Grid>
      </Paper>
    </Loading>
  );
}

/** Full-page placeholder shown while auth initialises. Reveals no protected content. */
export function PageSkeleton() {
  return (
    <Box sx={{ minHeight: '100vh', px: PAGE_PADDING.x, py: PAGE_PADDING.y }}>
      <ContentSkeleton />
    </Box>
  );
}
