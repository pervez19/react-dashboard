import type { RoleCode } from '../../roles/types/roleTypes';

/** A user as returned by /v1/users. `roles` and `roleIds` describe the same roles, in the same order. */
export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  roles: RoleCode[];
  roleIds: number[];
  /** Epoch milliseconds. */
  createdAt: number;
  /** false = deactivated: the user cannot sign in. */
  enabled: boolean;
}

/** Body of POST /v1/users. */
export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  roleIds: number[];
}

/** Body of PATCH /v1/users/{id}. */
export interface UpdateUserRequest {
  name: string;
  /** Only used by the backend's duplicate check: an existing user's email cannot be changed. */
  email: string;
}

export interface UserFormValues {
  [field: string]: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}
