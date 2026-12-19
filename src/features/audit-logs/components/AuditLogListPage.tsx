import { useState } from 'react';
import { Box, Grid, Stack, Typography } from '@mui/material';
import ViewIcon from '@mui/icons-material/VisibilityOutlined';
import RecordTypeIcon from '@mui/icons-material/CategoryOutlined';
import ActionIcon from '@mui/icons-material/BoltOutlined';
import RecordIdIcon from '@mui/icons-material/TagOutlined';
import { Report, enumOptions, humanize, type ReportConfig } from '../../../shared/components/Report';
import { Modal } from '../../../shared/components/Modal/Modal';
import { useAuth } from '../../../shared/hooks/useAuth';
import { auditLogService } from '../services/auditLogService';
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES, type AuditLog } from '../types/auditLogTypes';

/** Pretty-prints the stored JSON; shows the raw text if it isn't valid JSON. */
function prettyJson(value: string | null): string {
  if (!value) return '—';
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

function JsonBlock({ title, value }: { title: string; value: string | null }) {
  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>{title}</Typography>
      <Box component="pre" sx={{ m: 0, p: 1.5, bgcolor: 'action.hover', borderRadius: 1, overflow: 'auto', fontSize: 13, maxHeight: 400 }}>
        {prettyJson(value)}
      </Box>
    </Box>
  );
}

export default function AuditLogListPage() {
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const { accountId } = useAuth();

  const config: ReportConfig<AuditLog> = {
    title: 'Audit Logs',
    description: 'Who changed what, and when. Records cannot be edited.',
    fullPage: true,
    emptyMessage: 'There are no audit logs for this search yet.',
    fetch: (params, signal) => auditLogService.list(accountId, params, signal),
    search: { placeholder: 'Search by user email...' },
    defaultSort: { sortBy: 'performedAt', sortDirection: 'DESC' },
    exportFileName: 'audit-logs',
    filters: [
      { key: 'entityType', label: 'Record type', type: 'select', icon: <RecordTypeIcon />, options: enumOptions(AUDIT_ENTITY_TYPES) },
      { key: 'action', label: 'Action', type: 'select', icon: <ActionIcon />, options: enumOptions(AUDIT_ACTIONS) },
      { key: 'entityId', label: 'Record id', type: 'text', icon: <RecordIdIcon /> },
    ],
    columns: [
      { key: 'performedAt', title: 'When', type: 'datetime', sortable: true },
      { key: 'performedBy', title: 'User' },
      { key: 'action', title: 'Action', type: 'badge' },
      { key: 'entityType', title: 'Record type', render: (row) => humanize(row.entityType) },
      { key: 'entityId', title: 'Record id' },
    ],
    rowActions: [
      { key: 'view', label: 'View changes', icon: <ViewIcon fontSize="small" />, onClick: (row) => setSelected(row) },
    ],
  };

  return (
    <>
      <Report config={config} />

      <Modal
        open={!!selected}
        title={selected ? `${humanize(selected.action)} ${humanize(selected.entityType).toLowerCase()} #${selected.entityId}` : ''}
        onClose={() => setSelected(null)}
        maxWidth="md"
      >
        {selected && (
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              {new Date(selected.performedAt).toLocaleString()} by {selected.performedBy}
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}><JsonBlock title="Before" value={selected.oldValues} /></Grid>
              <Grid size={{ xs: 12, md: 6 }}><JsonBlock title="After" value={selected.newValues} /></Grid>
            </Grid>
          </Stack>
        )}
      </Modal>
    </>
  );
}
