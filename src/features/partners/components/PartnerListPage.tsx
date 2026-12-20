import { generatePath, useNavigate } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';
import ViewIcon from '@mui/icons-material/VisibilityOutlined';
import EditIcon from '@mui/icons-material/EditOutlined';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import StatusIcon from '@mui/icons-material/FlagOutlined';
import OrgTypeIcon from '@mui/icons-material/CorporateFareOutlined';
import { Report, enumOptions, type ReportConfig } from '../../../shared/components/Report';
import { notificationService } from '../../../core/services/notificationService';
import { PERMISSIONS } from '../../../core/constants/permissions';
import { ROUTES } from '../../../core/constants/appConstants';
import { useAuth } from '../../../shared/hooks/useAuth';
import { partnerService } from '../services/partnerService';
import { ORGANIZATION_TYPES, PARTNER_STATUSES, type Partner } from '../types/partnerTypes';

export default function PartnerListPage() {
  const navigate = useNavigate();
  const { accountId } = useAuth();

  const deletePartner = async (partner: Partner) => {
    await partnerService.remove(accountId, partner.id);
    notificationService.success(`Partner "${partner.organizationName}" deleted.`);
  };

  const config: ReportConfig<Partner> = {
    title: 'Partners',
    description: 'Organizations your account works with.',
    fullPage: true,
    emptyMessage: 'No partner organizations match this search yet.',
    fetch: (params, signal) => partnerService.list(accountId, params, signal),
    search: { placeholder: 'Search name, code, email, contact...' },
    defaultSort: { sortBy: 'createdAt', sortDirection: 'DESC' },
    exportFileName: 'partners',
    filters: [
      { key: 'status', label: 'Status', type: 'select', icon: <StatusIcon />, options: enumOptions(PARTNER_STATUSES) },
      { key: 'organizationType', label: 'Organization type', type: 'select', icon: <OrgTypeIcon />, options: enumOptions(ORGANIZATION_TYPES) },
    ],
    columns: [
      { key: 'organizationName', title: 'Organization', sortable: true },
      { key: 'organizationCode', title: 'Code', sortable: true },
      { key: 'organizationType', title: 'Type', type: 'badge' },
      { key: 'contactPerson', title: 'Contact person' },
      { key: 'email', title: 'Email' },
      { key: 'phone', title: 'Phone', hidden: true },
      { key: 'country', title: 'Country', hidden: true },
      { key: 'status', title: 'Status', type: 'badge', sortable: true },
      { key: 'createdAt', title: 'Created', type: 'date', sortable: true },
    ],
    headerActions: [
      {
        key: 'create',
        label: 'Create partner',
        icon: <AddIcon />,
        permission: PERMISSIONS.CREATE_PARTNER,
        onClick: () => navigate(ROUTES.PARTNER_NEW),
      },
    ],
    rowActions: [
      {
        key: 'view',
        label: 'View',
        icon: <ViewIcon fontSize="small" />,
        permission: PERMISSIONS.READ_PARTNERS,
        onClick: (row) => navigate(generatePath(ROUTES.PARTNER_DETAILS, { id: String(row.id) })),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: <EditIcon fontSize="small" />,
        permission: PERMISSIONS.UPDATE_PARTNER,
        // After saving or going back, the form returns here instead of to the details page.
        onClick: (row) => navigate(generatePath(ROUTES.PARTNER_EDIT, { id: String(row.id) }), { state: { from: ROUTES.PARTNERS } }),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: <DeleteIcon fontSize="small" />,
        color: 'error',
        permission: PERMISSIONS.DELETE_PARTNER,
        confirm: 'Delete this partner? Its active project assignments are removed too.',
        onClick: deletePartner,
      },
    ],
    bulkActions: [
      {
        key: 'delete',
        label: 'Delete selected',
        icon: <DeleteIcon fontSize="small" />,
        permission: PERMISSIONS.DELETE_PARTNER,
        confirm: 'Delete all selected partners? Their active project assignments are removed too.',
        // shortcut: one DELETE per row (at most one page); add a bulk endpoint if this gets slow.
        onClick: async (rows) => {
          await Promise.all(rows.map((row) => partnerService.remove(accountId, row.id)));
          notificationService.success(`${rows.length} partner(s) deleted.`);
        },
      },
    ],
  };

  return <Report config={config} />;
}
