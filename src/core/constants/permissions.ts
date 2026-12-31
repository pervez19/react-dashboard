/**
 * Permission values checked by partner-organization-service (see its API.md) and authentication-services.
 * They arrive in the access token's `authorities` claim. A Super Admin passes every check.
 */
export const PERMISSIONS = {
  READ_PARTNERS: 'read-partners',
  CREATE_PARTNER: 'create-partner',
  UPDATE_PARTNER: 'update-partner',
  DELETE_PARTNER: 'delete-partner',

  READ_PROJECTS: 'read-projects',
  CREATE_PROJECT: 'create-project',
  UPDATE_PROJECT: 'update-project',
  DELETE_PROJECT: 'delete-project',

  READ_PARTNER_PROJECTS: 'read-partner-projects',
  ASSIGN_PARTNER_PROJECT: 'assign-partner-project',
  UPDATE_PARTNER_PROJECT: 'update-partner-project',
  REMOVE_PARTNER_PROJECT: 'remove-partner-project',

  READ_PARTNER_DASHBOARD: 'read-partner-dashboard',
  READ_AUDIT_LOGS: 'read-audit-logs',

  READ_USERS: 'read-users',
  READ_USER: 'read-user',
  CREATE_USER: 'create-user',
  UPDATE_USER: 'update-user',
  DELETE_USER: 'delete-user',
  READ_ROLES: 'read-roles',
  CREATE_ROLE: 'create-role',
  UPDATE_ROLE: 'update-role',
  DELETE_ROLE: 'delete-role',
  ASSIGN_ROLE_PERMISSIONS: 'assign-role-permissions',
  READ_PERMISSIONS: 'read-permissions',

  // "Export CSV" button of each list. Checked only here: the file is made in the browser from rows the user can read.
  EXPORT_PARTNERS: 'export-partners',
  EXPORT_PROJECTS: 'export-projects',
  EXPORT_PARTNER_PROJECTS: 'export-partner-projects',
  EXPORT_AUDIT_LOGS: 'export-audit-logs',
  EXPORT_USERS: 'export-users',
  EXPORT_ROLES: 'export-roles',
  EXPORT_PERMISSIONS: 'export-permissions',
} as const;
