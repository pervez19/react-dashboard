import { lazy } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router-dom';
import { AuthGuard } from './core/guards/AuthGuard';
import { NoAuthGuard } from './core/guards/NoAuthGuard';
import { PermissionGuard } from './core/guards/PermissionGuard';
import { PERMISSIONS } from './core/constants/permissions';
import { ROUTES } from './core/constants/appConstants';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

// Feature pages are code-split; each layout wraps its <Outlet/> in <Suspense>.
const Login = lazy(() => import('./features/auth/components/Login'));
const Register = lazy(() => import('./features/auth/components/Register'));
const PartnerDashboardPage = lazy(() => import('./features/partner-dashboard/components/PartnerDashboardPage'));
const PartnerListPage = lazy(() => import('./features/partners/components/PartnerListPage'));
const PartnerFormPage = lazy(() => import('./features/partners/components/PartnerFormPage'));
const PartnerDetailsPage = lazy(() => import('./features/partners/components/PartnerDetailsPage'));
const ProjectListPage = lazy(() => import('./features/projects/components/ProjectListPage'));
const ProjectFormPage = lazy(() => import('./features/projects/components/ProjectFormPage'));
const ProjectDetailsPage = lazy(() => import('./features/projects/components/ProjectDetailsPage'));
const AssignmentListPage = lazy(() => import('./features/partner-projects/components/AssignmentListPage'));
const AuditLogListPage = lazy(() => import('./features/audit-logs/components/AuditLogListPage'));
const UserListPage = lazy(() => import('./features/users/components/UserListPage'));
const UserFormPage = lazy(() => import('./features/users/components/UserFormPage'));
const UserDetailsPage = lazy(() => import('./features/users/components/UserDetailsPage'));
const RoleListPage = lazy(() => import('./features/roles/components/RoleListPage'));
const RoleFormPage = lazy(() => import('./features/roles/components/RoleFormPage'));
const RoleDetailsPage = lazy(() => import('./features/roles/components/RoleDetailsPage'));
const PermissionListPage = lazy(() => import('./features/roles/components/PermissionListPage'));
const Welcome = lazy(() => import('./core/components/Welcome/Welcome'));
const NotFound = lazy(() => import('./core/components/NotFound/NotFound'));

/** Each page needs its permission (the backend checks it again). */
const withPermission = (permission: string, path: string, element: JSX.Element): RouteObject => ({
  element: <PermissionGuard permissions={[permission]} />,
  children: [{ path, element }],
});

const partnerOrganizationRoutes: RouteObject[] = [
  withPermission(PERMISSIONS.READ_PARTNER_DASHBOARD, ROUTES.DASHBOARD, <PartnerDashboardPage />),
  withPermission(PERMISSIONS.READ_PARTNERS, ROUTES.PARTNERS, <PartnerListPage />),
  withPermission(PERMISSIONS.CREATE_PARTNER, ROUTES.PARTNER_NEW, <PartnerFormPage />),
  withPermission(PERMISSIONS.READ_PARTNERS, ROUTES.PARTNER_DETAILS, <PartnerDetailsPage />),
  withPermission(PERMISSIONS.UPDATE_PARTNER, ROUTES.PARTNER_EDIT, <PartnerFormPage />),
  withPermission(PERMISSIONS.READ_PROJECTS, ROUTES.PROJECTS, <ProjectListPage />),
  withPermission(PERMISSIONS.CREATE_PROJECT, ROUTES.PROJECT_NEW, <ProjectFormPage />),
  withPermission(PERMISSIONS.READ_PROJECTS, ROUTES.PROJECT_DETAILS, <ProjectDetailsPage />),
  withPermission(PERMISSIONS.UPDATE_PROJECT, ROUTES.PROJECT_EDIT, <ProjectFormPage />),
  withPermission(PERMISSIONS.READ_PARTNER_PROJECTS, ROUTES.ASSIGNMENTS, <AssignmentListPage />),
  withPermission(PERMISSIONS.READ_AUDIT_LOGS, ROUTES.AUDIT_LOGS, <AuditLogListPage />),
];

const accessManagementRoutes: RouteObject[] = [
  withPermission(PERMISSIONS.READ_USERS, ROUTES.USERS, <UserListPage />),
  withPermission(PERMISSIONS.CREATE_USER, ROUTES.USER_NEW, <UserFormPage />),
  withPermission(PERMISSIONS.READ_USER, ROUTES.USER_DETAILS, <UserDetailsPage />),
  withPermission(PERMISSIONS.UPDATE_USER, ROUTES.USER_EDIT, <UserFormPage />),
  withPermission(PERMISSIONS.READ_ROLES, ROUTES.ROLES, <RoleListPage />),
  withPermission(PERMISSIONS.CREATE_ROLE, ROUTES.ROLE_NEW, <RoleFormPage />),
  withPermission(PERMISSIONS.READ_ROLES, ROUTES.ROLE_DETAILS, <RoleDetailsPage />),
  withPermission(PERMISSIONS.UPDATE_ROLE, ROUTES.ROLE_EDIT, <RoleFormPage />),
  withPermission(PERMISSIONS.READ_PERMISSIONS, ROUTES.PERMISSIONS, <PermissionListPage />),
];

export const routes: RouteObject[] = [
  // Guests see only login and register.
  {
    element: <NoAuthGuard />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: <Login /> },
          { path: ROUTES.REGISTER, element: <Register /> },
        ],
      },
    ],
  },
  // Everything else needs a signed-in user; guests are sent to login.
  {
    element: <AuthGuard />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: ROUTES.WELCOME, element: <Welcome /> },
          ...partnerOrganizationRoutes,
          ...accessManagementRoutes,
          {
            path: ROUTES.UNAUTHORIZED,
            element: (
              <NotFound code="403" title="Access denied" description="You don't have permission to view this page." />
            ),
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routes);
