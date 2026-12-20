import { useCallback, useState } from 'react';
import { PencilSimple as EditIcon, Trash as DeleteIcon } from '@phosphor-icons/react';
import { Link as RouterLink, generatePath, useNavigate, useParams } from 'react-router-dom';
import { Alert, Divider, Link, Paper, Stack, Typography } from '@mui/material';
import { Button } from '../../../shared/components/Button/Button';
import { ContentSkeleton } from '../../../core/components/Skeleton/Skeleton';
import { PageHeader } from '../../../shared/components/PageHeader/PageHeader';
import { DetailList } from '../../../shared/components/DetailList/DetailList';
import { ConfirmDialog } from '../../../shared/components/ConfirmDialog/ConfirmDialog';
import { BADGE_COLORS, humanize } from '../../../shared/components/Report';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { ButtonType } from '../../../core/enums/ButtonTypeEnum';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { ROUTES } from '../../../core/constants/appConstants';
import { AssignmentReport } from '../../partner-projects/components/AssignmentReport';
import { partnerService } from '../services/partnerService';
import { StatusBadge } from '../../../shared/components/StatusBadge/StatusBadge';

const dateTime = (epochMs: number) => new Date(epochMs).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export default function PartnerDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { hasPermission, accountId } = useAuth();
  const fetchPartner = useCallback((signal: AbortSignal) => partnerService.get(accountId, id, signal), [accountId, id]);
  const { data: partner, isLoading, error } = useApi(fetchPartner);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isLoading) return <ContentSkeleton />;
  if (error || !partner) return <Alert severity="error">{error?.message ?? 'Partner not found.'}</Alert>;

  const deletePartner = async () => {
    setDeleting(true);
    try {
      await partnerService.remove(accountId, partner.id);
      notificationService.success(`Partner "${partner.organizationName}" deleted.`);
      navigate(ROUTES.PARTNERS);
    } catch {
      setDeleting(false); // the error interceptor has shown the message
      setConfirmDelete(false);
    }
  };

  return (
    <Stack spacing={2}>
      <PageHeader
        title={partner.organizationName}
        subtitle={partner.organizationCode}
        backTo={ROUTES.PARTNERS}
        backLabel="All partners"
        actions={
          <>
            {hasPermission(PERMISSIONS.UPDATE_PARTNER) && (
              <Button kind={ButtonType.SECONDARY} startIcon={<EditIcon />} component={RouterLink}
                to={generatePath(ROUTES.PARTNER_EDIT, { id: String(partner.id) })}>
                Edit
              </Button>
            )}
            {hasPermission(PERMISSIONS.DELETE_PARTNER) && (
              <Button kind={ButtonType.DANGER} startIcon={<DeleteIcon />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />

      <Paper variant="outlined" sx={{ p: 2 }}>
        <DetailList
          items={[
            { label: 'Status', value: <StatusBadge label={humanize(partner.status)} color={BADGE_COLORS[partner.status]} /> },
            { label: 'Organization type', value: humanize(partner.organizationType) },
            { label: 'Contact person', value: partner.contactPerson },
            { label: 'Email', value: partner.email && <Link href={`mailto:${partner.email}`}>{partner.email}</Link> },
            { label: 'Phone', value: partner.phone },
            {
              label: 'Website',
              value: partner.website && /^https?:\/\//i.test(partner.website)
                ? <Link href={partner.website} target="_blank" rel="noopener noreferrer">{partner.website}</Link>
                : partner.website, // only http(s) links are clickable (no javascript: URLs)
            },
            { label: 'Address', value: partner.address },
            { label: 'Country', value: partner.country },
            { label: 'Description', value: partner.description, wide: true },
          ]}
        />
        <Divider sx={{ my: 1.5 }} />
        <Typography variant="caption" color="text.secondary" component="p">
          Created {dateTime(partner.createdAt)} by {partner.createdBy ?? 'unknown'}
          {' · '}
          Last updated {dateTime(partner.updatedAt)} by {partner.updatedBy ?? 'unknown'}
        </Typography>
      </Paper>

      {hasPermission(PERMISSIONS.READ_PARTNER_PROJECTS) && (
        <AssignmentReport
          title="Projects"
          description="Projects this partner takes part in."
          partner={{ id: partner.id, label: `${partner.organizationName} (${partner.organizationCode})` }}
          readOnly
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        message="Delete this partner? Its active project assignments are removed too."
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void deletePartner()}
      />
    </Stack>
  );
}
