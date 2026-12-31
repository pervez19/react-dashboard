export const APP_NAME = 'Partner Organization';

export const ROUTES = {
  // The site's base URL is the login page; signed-in users are sent on to the dashboard (NoAuthGuard).
  LOGIN: '/',
  REGISTER: '/register',
  WELCOME: '/welcome',
  DASHBOARD: '/dashboard',
  UNAUTHORIZED: '/unauthorized',

  PARTNERS: '/partners',
  PARTNER_NEW: '/partners/new',
  PARTNER_DETAILS: '/partners/:id',
  PARTNER_EDIT: '/partners/:id/edit',
  PROJECTS: '/projects',
  PROJECT_NEW: '/projects/new',
  PROJECT_DETAILS: '/projects/:id',
  PROJECT_EDIT: '/projects/:id/edit',
  ASSIGNMENTS: '/assignments',
  AUDIT_LOGS: '/audit-logs',
  USERS: '/users',
  USER_NEW: '/users/new',
  USER_DETAILS: '/users/:id',
  USER_EDIT: '/users/:id/edit',
  ROLES: '/roles',
  ROLE_NEW: '/roles/new',
  ROLE_DETAILS: '/roles/:id',
  ROLE_EDIT: '/roles/:id/edit',
  PERMISSIONS: '/permissions',
} as const;

/** Padding of the page area (theme spacing units). Full-page reports cancel it so the table runs edge to edge. */
export const PAGE_PADDING = { x: { xs: 1.5, md: 2 }, y: { xs: 1.5, md: 2 } } as const;

/**
 * Full width box: cancels the page's side padding so it runs edge to edge (list tables, details-page sections),
 * with no side borders or rounded corners. Inner padding keeps its content lined up with the page title.
 */
export const FULL_BLEED = {
  mx: { xs: -PAGE_PADDING.x.xs, md: -PAGE_PADDING.x.md },
  px: PAGE_PADDING.x,
  borderLeft: 0,
  borderRight: 0,
  borderRadius: 0,
} as const;

/** Where users land after login when they weren't sent to login from a protected page. */
export const DEFAULT_AUTHENTICATED_ROUTE = ROUTES.DASHBOARD;

/** Refresh the access token this many seconds before it expires, to avoid a guaranteed 401. */
export const TOKEN_EXPIRY_SKEW_SECONDS = 30;

export const NOTIFICATION_AUTO_HIDE_MS = 6000;
export const MAX_VISIBLE_NOTIFICATIONS = 3;

/** CSRF double-submit cookie/header names; must match the backend. */
export const XSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const XSRF_HEADER_NAME = 'X-XSRF-TOKEN';

/** Header the API gateway's ApiKeyFilter reads (AppConstant.GATEWAY_KEY). */
export const GATEWAY_KEY_HEADER = 'gatewayKey';

export const PASSWORD_MIN_LENGTH = 8;
