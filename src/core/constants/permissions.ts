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
} as const;
