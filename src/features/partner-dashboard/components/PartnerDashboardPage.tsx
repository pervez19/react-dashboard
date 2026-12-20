import { useCallback, type ReactNode } from 'react';
import { Link as RouterLink, generatePath } from 'react-router-dom';
import {
  Alert, Box, Card, CardContent, Grid, LinearProgress, Link, List, ListItem, ListItemText, Stack, Typography,
} from '@mui/material';
import { Button } from '../../../shared/components/Button/Button';
import { LinesSkeleton, Loading, Skeleton } from '../../../core/components/Skeleton/Skeleton';
import { EmptyState } from '../../../shared/components/EmptyState/EmptyState';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { BADGE_COLORS, humanize } from '../../../shared/components/Report';
import { useApi } from '../../../shared/hooks/useApi';
import { formatNumber } from '../../../core/utils/commonUtils';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { ROUTES } from '../../../core/constants/appConstants';
import type { ApiError } from '../../../core/interceptors/errorInterceptor';
import { useAuth } from '../../../shared/hooks/useAuth';
import { partnerDashboardService } from '../services/partnerDashboardService';
import { StatusBadge } from '../../../shared/components/StatusBadge/StatusBadge';

/** Shows a shimmering placeholder (text lines unless `skeleton` is given), an error with Retry, or the content. */
function Loadable<T>(props: {
  data: T | null; isLoading: boolean; error: ApiError | null; reload: () => void;
  skeleton?: ReactNode; children: (data: T) => ReactNode;
}) {
  if (props.isLoading) return props.skeleton ?? <LinesSkeleton />;
  if (props.error || props.data === null) {
    return (
      <Alert severity="error" action={<Button kind={ButtonType.TEXT} size="small" onClick={props.reload}>Retry</Button>}>
        {props.error?.message ?? 'Could not load this section.'}
      </Alert>
    );
  }
  return <>{props.children(props.data)}</>;
}

function StatCardsSkeleton() {
  return (
    <Loading>
      <Grid container spacing={2}>
        {Array.from({ length: 8 }, (_, i) => (
          <Grid key={i} size={{ xs: 6, md: 3 }}><Skeleton variant="rounded" height={92} /></Grid>
        ))}
      </Grid>
    </Loading>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography color="text.secondary" gutterBottom>{label}</Typography>
        <Typography variant="h4" component="p" fontWeight={700}>{formatNumber(value)}</Typography>
      </CardContent>
    </Card>
  );
}

/**
 * Horizontal bars: one per row, length relative to the largest count, the number written next to it.
 * One series, so one colour and no legend; the written numbers mean colour is never needed to read it.
 */
function BarList({ rows, emptyText }: { rows: { key: string | number; label: string; count: number }[]; emptyText: string }) {
  if (rows.length === 0 || rows.every((r) => r.count === 0)) return <EmptyState title={emptyText} />;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {rows.map((row) => (
        <Box component="li" key={row.key}>
          <Stack direction="row" justifyContent="space-between" spacing={2}>
            <Typography variant="body2" noWrap title={row.label}>{row.label}</Typography>
            <Typography variant="body2" fontWeight={600}>{formatNumber(row.count)}</Typography>
          </Stack>
          <LinearProgress
            variant="determinate"
            value={max === 0 ? 0 : (row.count / max) * 100}
            aria-label={`${row.label}: ${row.count}`}
            sx={{ height: 8, borderRadius: 4, mt: 0.5 }}
          />
        </Box>
      ))}
    </Stack>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="h6" component="h2" gutterBottom>{title}</Typography>
        {children}
      </CardContent>
    </Card>
  );
}

const shortDate = (epochMs: number) => new Date(epochMs).toLocaleDateString(undefined, { dateStyle: 'medium' });

export default function PartnerDashboardPage() {
  const { accountId } = useAuth();
  // useCallback: useApi fetches again only when the account changes
  const overview = useApi(useCallback((signal: AbortSignal) => partnerDashboardService.overview(accountId, signal), [accountId]));
  const statistics = useApi(
    useCallback((signal: AbortSignal) => partnerDashboardService.projectStatistics(accountId, signal), [accountId]),
  );
  const recent = useApi(useCallback((signal: AbortSignal) => partnerDashboardService.recent(accountId, signal), [accountId]));

  return (
    <Stack spacing={3}>
      <PageHeader title="Dashboard" subtitle="Figures for your account." />

      <Loadable {...overview} skeleton={<StatCardsSkeleton />}>
        {(o) => (
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Total partners" value={o.totalPartners} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Active partners" value={o.activePartners} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Total projects" value={o.totalProjects} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Ongoing projects" value={o.ongoingProjects} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Planned projects" value={o.plannedProjects} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Completed projects" value={o.completedProjects} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="On-hold projects" value={o.onHoldProjects} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><StatCard label="Cancelled projects" value={o.cancelledProjects} /></Grid>
          </Grid>
        )}
      </Loadable>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Projects by status">
            <Loadable {...statistics}>
              {(s) => (
                <BarList
                  emptyText="No projects yet"
                  rows={s.byStatus.map((row) => ({ key: row.label, label: humanize(row.label), count: row.count }))}
                />
              )}
            </Loadable>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Active projects per partner (top 10)">
            <Loadable {...statistics}>
              {(s) => (
                <BarList
                  emptyText="No partners assigned to projects yet"
                  rows={s.byPartner.map((row) => ({ key: row.partnerId, label: row.partnerName, count: row.count }))}
                />
              )}
            </Loadable>
          </Section>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Recently added partners">
            <Loadable {...recent}>
              {(r) =>
                r.recentPartners.length === 0 ? (
                  <EmptyState title="No partners yet" />
                ) : (
                  <List disablePadding>
                    {r.recentPartners.map((p) => (
                      <ListItem key={p.id} divider disableGutters secondaryAction={
                        <StatusBadge label={humanize(p.status)} color={BADGE_COLORS[p.status]} />
                      }>
                        <ListItemText
                          primary={<Link component={RouterLink} to={generatePath(ROUTES.PARTNER_DETAILS, { id: String(p.id) })}>{p.organizationName}</Link>}
                          secondary={`${p.organizationCode} · added ${shortDate(p.createdAt)}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                )
              }
            </Loadable>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Section title="Recently created projects">
            <Loadable {...recent}>
              {(r) =>
                r.recentProjects.length === 0 ? (
                  <EmptyState title="No projects yet" />
                ) : (
                  <List disablePadding>
                    {r.recentProjects.map((p) => (
                      <ListItem key={p.id} divider disableGutters secondaryAction={
                        <StatusBadge label={humanize(p.status)} color={BADGE_COLORS[p.status]} />
                      }>
                        <ListItemText
                          primary={<Link component={RouterLink} to={generatePath(ROUTES.PROJECT_DETAILS, { id: String(p.id) })}>{p.projectName}</Link>}
                          secondary={`${p.projectCode} · created ${shortDate(p.createdAt)}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                )
              }
            </Loadable>
          </Section>
        </Grid>
      </Grid>
    </Stack>
  );
}
