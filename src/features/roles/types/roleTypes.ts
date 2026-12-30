/** Fixed role types of authentication-services (RoleEnum). An account can have several roles of one type. */
export type RoleCode = 'ROLE_SUPER_ADMIN' | 'ROLE_ADMIN' | 'ROLE_MODERATOR';

/** A role of the signed-in user's account, as returned by /v1/roles. */
export interface AccountRole {
  id: number;
  name: string;
  code: RoleCode;
  description: string | null;
  /** Created by the backend together with the account. */
  isDefault: boolean;
  /** Epoch milliseconds. Missing when only the role's type is known (see rolesOf). */
  createdAt?: number;
}

export interface Permission {
  id: number;
  name: string;
  /** What the backend checks, e.g. "read-users". */
  value: string;
  description: string | null;
}

/** Body of POST /v1/roles. */
export interface CreateRoleRequest {
  name: string;
  code: RoleCode;
  description: string | null;
}

/** Body of PUT /v1/roles. The backend ignores empty values, so a description cannot be cleared. */
export interface UpdateRoleRequest {
  id: number;
  name: string;
  description: string | null;
}

export interface RoleFormValues {
  [field: string]: string;
  name: string;
  description: string;
}
