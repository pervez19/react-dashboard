import { useState } from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/EditOutlined';
import RemoveIcon from '@mui/icons-material/LinkOff';
import RelationshipIcon from '@mui/icons-material/LinkOutlined';
import StatusIcon from '@mui/icons-material/FlagOutlined';
import { Report, enumOptions, type ReportColumn, type ReportConfig, type ReportFilter } from '../../../shared/components/Report';
import { notificationService } from '../../../core/services/notificationService';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { useAuth } from '../../../shared/hooks/useAuth';
import { partnerProjectService } from '../services/partnerProjectService';
import { ASSIGNMENT_STATUSES, RELATIONSHIP_TYPES, type Assignment, type PickerOption } from '../types/partnerProjectTypes';
import { AssignmentDialog } from './AssignmentDialog';

interface AssignmentReportProps {
  /** Show only this partner's projects (partner details page). */
  partner?: PickerOption;
  /** Show only this project's partners (project details page). */
  project?: PickerOption;
  title: string;
  description?: string;
  /** This report is the whole page (Assignments page), not a section of a details page. */
  fullPage?: boolean;
  /** Only list: no assign, edit or remove (details pages; changes are made on the Assignments page). */
  readOnly?: boolean;
}

/** Dialog state: closed, assigning a new one, or editing an existing one. */
type DialogState = { mode: 'closed' } | { mode: 'assign' } | { mode: 'edit'; assignment: Assignment };

/**
 * List of partner-project assignments with assign / edit / remove (unless `readOnly`).
 * Without `partner` or `project` it lists every assignment of the account (Assignments page).
 */
export function AssignmentReport({ partner, project, title, description, fullPage, readOnly }: AssignmentReportProps) {
  const [dialog, setDialog] = useState<DialogState>({ mode: 'closed' });
  const { accountId } = useAuth();
  const [reloadKey, setReloadKey] = useState(0);

  const fetch: ReportConfig<Assignment>['fetch'] = (params, signal) => {
    if (partner) return partnerProjectService.listByPartner(accountId, partner.id, params, signal);
    if (project) return partnerProjectService.listByProject(accountId, project.id, params, signal);
    return partnerProjectService.list(accountId, params, signal);
  };

  const partnerColumns: ReportColumn<Assignment>[] = [
    { key: 'partnerName', title: 'Partner' },
    { key: 'partnerCode', title: 'Partner code', hidden: true },
  ];
  const projectColumns: ReportColumn<Assignment>[] = [
    { key: 'projectName', title: 'Project' },
    { key: 'projectCode', title: 'Project code', hidden: true },
  ];

  const filters: ReportFilter[] = [
    { key: 'relationshipType', label: 'Relationship', type: 'select', icon: <RelationshipIcon />, options: enumOptions(RELATIONSHIP_TYPES) },
  ];
  // Only the account-wide list can show removed assignments; the per-partner/project lists are active only.
  if (!partner && !project) {
    filters.push({ key: 'status', label: 'Status', type: 'select', icon: <StatusIcon />, options: enumOptions(ASSIGNMENT_STATUSES) });
  }

  const removeAssignment = async (row: Assignment) => {
    await partnerProjectService.remove(accountId, row.partnerId, row.projectId);
    notificationService.success(`${row.partnerName} removed from ${row.projectName}.`);
  };

  const config: ReportConfig<Assignment> = {
    title,
    description,
    fullPage,
    fetch,
    reloadKey,
    search: { placeholder: partner ? 'Search projects...' : project ? 'Search partners...' : 'Search partner or project...' },
    defaultSort: { sortBy: 'assignedDate', sortDirection: 'DESC' },
    exportFileName: 'partner-project-assignments',
    filters,
    columns: [
      ...(partner ? [] : partnerColumns),
      ...(project ? [] : projectColumns),
      { key: 'relationshipType', title: 'Relationship', type: 'badge', sortable: true },
      { key: 'assignedDate', title: 'Assigned', type: 'date', sortable: true },
      { key: 'remarks', title: 'Remarks' },
      { key: 'status', title: 'Status', type: 'badge' },
      { key: 'createdBy', title: 'Assigned by', hidden: true },
    ],
    headerActions: readOnly ? [] : [
      {
        key: 'assign',
        label: partner ? 'Assign to project' : project ? 'Add partner' : 'Assign partner',
        icon: <AddIcon />,
        permission: PERMISSIONS.ASSIGN_PARTNER_PROJECT,
        onClick: () => setDialog({ mode: 'assign' }),
      },
    ],
    rowActions: readOnly ? [] : [
      {
        key: 'edit',
        label: 'Edit',
        icon: <EditIcon fontSize="small" />,
        permission: PERMISSIONS.UPDATE_PARTNER_PROJECT,
        hidden: (row) => row.status !== 'ACTIVE',
        onClick: (row) => setDialog({ mode: 'edit', assignment: row }),
      },
      {
        key: 'remove',
        label: 'Remove',
        icon: <RemoveIcon fontSize="small" />,
        color: 'error',
        permission: PERMISSIONS.REMOVE_PARTNER_PROJECT,
        hidden: (row) => row.status !== 'ACTIVE',
        confirm: 'Remove this partner from the project? The assignment stays in the history.',
        onClick: removeAssignment,
      },
    ],
  };

  const closeDialog = () => setDialog({ mode: 'closed' });

  return (
    <>
      <Report config={config} />
      {dialog.mode !== 'closed' && (
        <AssignmentDialog
          assignment={dialog.mode === 'edit' ? dialog.assignment : undefined}
          partner={partner}
          project={project}
          onClose={closeDialog}
          onSaved={() => {
            closeDialog();
            setReloadKey((key) => key + 1);
          }}
        />
      )}
    </>
  );
}
