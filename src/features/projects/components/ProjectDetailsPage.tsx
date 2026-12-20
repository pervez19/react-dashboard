import { useCallback, useState } from 'react';
import { PencilSimple as EditIcon, Trash as DeleteIcon } from '@phosphor-icons/react';
import { Link as RouterLink, generatePath, useNavigate, useParams } from 'react-router-dom';
import { Alert, Paper, Stack } from '@mui/material';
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
import { projectService } from '../services/projectService';
import { StatusBadge } from '../../../shared/components/StatusBadge/StatusBadge';

const dateTime = (epochMs: number) => new Date(epochMs).toLocaleString();
// "yyyy-MM-dd" is a calendar date: format it in UTC so it never shifts by a day.
const calendarDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' }) : null;
const money = (value: number | null) =>
  value === null ? null : value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ProjectDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { hasPermission, accountId } = useAuth();
  const fetchProject = useCallback((signal: AbortSignal) => projectService.get(accountId, id, signal), [accountId, id]);
  const { data: project, isLoading, error } = useApi(fetchProject);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (isLoading) return <ContentSkeleton />;
  if (error || !project) return <Alert severity="error">{error?.message ?? 'Project not found.'}</Alert>;

  const deleteProject = async () => {
    setDeleting(true);
    try {
      await projectService.remove(accountId, project.id);
      notificationService.success(`Project "${project.projectName}" deleted.`);
      navigate(ROUTES.PROJECTS);
    } catch {
      setDeleting(false); // the error interceptor has shown the message
      setConfirmDelete(false);
    }
  };

  return (
    <Stack spacing={3}>
      <PageHeader
        title={project.projectName}
        subtitle={project.projectCode}
        backTo={ROUTES.PROJECTS}
        backLabel="All projects"
        actions={
          <>
            {hasPermission(PERMISSIONS.UPDATE_PROJECT) && (
              <Button kind={ButtonType.SECONDARY} startIcon={<EditIcon />} component={RouterLink}
                to={generatePath(ROUTES.PROJECT_EDIT, { id: String(project.id) })}>
                Edit
              </Button>
            )}
            {hasPermission(PERMISSIONS.DELETE_PROJECT) && (
              <Button kind={ButtonType.DANGER} startIcon={<DeleteIcon />} onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            )}
          </>
        }
      />

      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
        <DetailList
          items={[
            { label: 'Status', value: <StatusBadge label={humanize(project.status)} color={BADGE_COLORS[project.status]} /> },
            { label: 'Start date', value: calendarDate(project.startDate) },
            { label: 'End date', value: calendarDate(project.endDate) },
            { label: 'Budget', value: money(project.budget) },
            { label: 'Funding source', value: project.fundingSource },
            { label: 'Location', value: project.location },
            { label: 'Created', value: `${dateTime(project.createdAt)} by ${project.createdBy ?? 'unknown'}` },
            { label: 'Last updated', value: `${dateTime(project.updatedAt)} by ${project.updatedBy ?? 'unknown'}` },
            { label: 'Description', value: project.description, wide: true },
          ]}
        />
      </Paper>

      {hasPermission(PERMISSIONS.READ_PARTNER_PROJECTS) && (
        <AssignmentReport
          title="Partners"
          description="Partner organizations taking part in this project."
          project={{ id: project.id, label: `${project.projectName} (${project.projectCode})` }}
          readOnly
        />
      )}

      <ConfirmDialog
        open={confirmDelete}
        message="Delete this project? Its active partner assignments are removed too."
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void deleteProject()}
      />
    </Stack>
  );
}
