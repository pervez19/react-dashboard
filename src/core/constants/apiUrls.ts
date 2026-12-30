/** Paths relative to VITE_API_BASE_URL. */
export const API_URLS = {
  AUTH: {
    LOGIN: '/v1/auth/signin',
    REGISTER: '/v1/auth/signup',
    REFRESH: '/v1/auth/refresh-token',
    LOGOUT: '/v1/auth/logout',
    ME: '/auth/me',
  },
  // authentication-services
  USERS: '/v1/users',
  ROLES: '/v1/roles',
  PERMISSIONS: '/v1/permissions',
  // partner-organization-service (see its API.md)
  PARTNERS: '/v1/partners',
  PROJECTS: '/v1/projects',
  PARTNER_PROJECTS: '/v1/partner-projects',
  PARTNER_DASHBOARD: '/v1/partner-dashboard',
  AUDIT_LOGS: '/v1/audit-logs',
} as const;
