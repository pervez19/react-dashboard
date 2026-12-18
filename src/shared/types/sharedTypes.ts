import type { ReactNode } from 'react';
import type { Role } from '../../core/enums/RoleEnum';

/** Error body we accept from the backend. Every field is unknown because we can't trust it. */
export interface ApiErrorBody {
  message?: unknown;
  code?: unknown;
  errors?: unknown;
}

export type FieldErrors = Record<string, string>;

export type ThemeMode = 'light' | 'dark' | 'system';

/** A navigation entry; `roles` / `permissions` empty or undefined = visible to every signed-in user. */
export interface NavItem {
  label: string;
  to: string;
  icon?: ReactNode;
  roles?: readonly Role[];
  /** The user needs at least one of these permissions (from the access token). */
  permissions?: readonly string[];
}

/** Every backend response: `{ status: "success", message, data }`. */
export interface ApiResponse<T> {
  status: string;
  message: string;
  data: T;
}

/** A page of a server-side paged list (the `data` of a list endpoint). */
export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}
