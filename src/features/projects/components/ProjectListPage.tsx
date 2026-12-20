import { useCallback } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import ViewIcon from '@mui/icons-material/VisibilityOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import StatusIcon from '@mui/icons-material/FlagOutlined';
import PartnerIcon from '@mui/icons-material/HandshakeOutlined';
import { Report, enumOptions, type ReportConfig } from '../../../shared/components/Report';
import { useApi } from '../../../shared/hooks/useApi';
import { useAuth } from '../../../shared/hooks/useAuth';
import { notificationService } from '../../../core/services/notificationService';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { ROUTES } from '../../../core/constants/appConstants';
import { partnerService } from '../../partners/services/partnerService';
import { projectService } from '../services/projectService';
import { PROJECT_STATUSES, type Project } from '../types/projectTypes';

export default function ProjectListPage() {
  const navigate = useNavigate();
  const { hasPermission, accountId } = useAuth();
  const canReadPartners = hasPermission(PERMISSIONS.READ_PARTNERS);

  // Options of the "Partner" filter.
  // shortcut: only the first 100 partners (by name) are offered; switch to a searchable filter if accounts grow past that.
  const fetchPartners = useCallback(
    (signal: AbortSignal) =>
      canReadPartners
        ? partnerService.list(accountId, { page: 0, size: 100, sortBy: 'organizationName', sortDirection: 'ASC' }, signal)
        : Promise.resolve(null),
    [canReadPartners, accountId],
  );
  const { data: partners } = useApi(fetchPartners);
  const partnerOptions = (partners?.content ?? []).map((p) => ({ label: p.organizationName, value: String(p.id) }));

  const deleteProject = async (project: Project) => {
    await projectService.remove(accountId, project.id);
    notificationService.success(`Project "${project.projectName}" deleted.`);
  };

  const config: ReportConfig<Project> = {
    title: 'Projects',
    description: 'Projects of your account and their status.',
    fullPage: true,
    emptyMessage: 'No projects match this search yet.',
    fetch: (params, signal) => projectService.list(accountId, params, signal),
    search: { placeholder: 'Search name or code...' },
    defaultSort: { sortBy: 'createdAt', sortDirection: 'DESC' },
    exportFileName: 'projects',
    filters: [
      { key: 'status', label: 'Status', type: 'select', icon: <StatusIcon />, options: enumOptions(PROJECT_STATUSES) },
      { key: 'startDate', label: 'Start date', type: 'dateRange' }, // sends startDateFrom / startDateTo
      ...(canReadPartners ? [{ key: 'partnerId', label: 'Partner', type: 'select' as const, icon: <PartnerIcon />, options: partnerOptions }] : []),
    ],
    columns: [
      { key: 'projectName', title: 'Project', sortable: true },
      { key: 'projectCode', title: 'Code', sortable: true },
      { key: 'status', title: 'Status', type: 'badge', sortable: true },
      { key: 'startDate', title: 'Start', type: 'date', sortable: true },
      { key: 'endDate', title: 'End', type: 'date', sortable: true },
      { key: 'budget', title: 'Budget', type: 'currency', sortable: true },
      { key: 'fundingSource', title: 'Funding source', hidden: true },
      { key: 'location', title: 'Location', hidden: true },
      { key: 'createdAt', title: 'Created', type: 'date', sortable: true, hidden: true },
    ],
    headerActions: [
      {
        key: 'create',
        label: 'Create project',
        icon: <AddIcon />,
        permission: PERMISSIONS.CREATE_PROJECT,
        onClick: () => navigate(ROUTES.PROJECT_NEW),
      },
    ],
    rowActions: [
      {
        key: 'view',
        label: 'View',
        icon: <ViewIcon fontSize="small" />,
        permission: PERMISSIONS.READ_PROJECTS,
        onClick: (row) => navigate(generatePath(ROUTES.PROJECT_DETAILS, { id: String(row.id) })),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: <EditIcon fontSize="small" />,
        permission: PERMISSIONS.UPDATE_PROJECT,
        // After saving or going back, the form returns here instead of to the details page.
        onClick: (row) => navigate(generatePath(ROUTES.PROJECT_EDIT, { id: String(row.id) }), { state: { from: ROUTES.PROJECTS } }),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: <DeleteIcon fontSize="small" />,
        color: 'error',
        permission: PERMISSIONS.DELETE_PROJECT,
        confirm: 'Delete this project? Its active partner assignments are removed too.',
        onClick: deleteProject,
      },
    ],
    bulkActions: [
      {
        key: 'delete',
        label: 'Delete selected',
        icon: <DeleteIcon fontSize="small" />,
        permission: PERMISSIONS.DELETE_PROJECT,
        confirm: 'Delete all selected projects? Their active partner assignments are removed too.',
        // shortcut: one DELETE per row (at most one page); add a bulk endpoint if this gets slow.
        onClick: async (rows) => {
          await Promise.all(rows.map((row) => projectService.remove(accountId, row.id)));
          notificationService.success(`${rows.length} project(s) deleted.`);
        },
      },
    ],
  };

  return <Report config={config} />;
}
