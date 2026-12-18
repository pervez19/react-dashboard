import { decodeJwt } from './jwtUtils';

// UI-only checks: they decide what to render. The backend checks the same permissions on every request.

export const SUPER_ADMIN_AUTHORITY = 'ROLE_SUPER_ADMIN';

/** The token's `authorities` claim (roles like "ROLE_ADMIN" and permissions like "read-partners"). */
export function getAuthorities(accessToken: string | null): string[] {
  const claim = accessToken ? decodeJwt(accessToken)?.authorities : undefined;
  if (!Array.isArray(claim)) return [];
  return claim.filter((authority): authority is string => typeof authority === 'string');
}

/** A Super Admin has every permission, exactly like the backend's @PreAuthorize checks. */
export function hasPermission(authorities: readonly string[], permission: string): boolean {
  return authorities.includes(SUPER_ADMIN_AUTHORITY) || authorities.includes(permission);
}

/** True when `required` is empty (no restriction) or the user has at least one of them. */
export function hasAnyPermission(authorities: readonly string[], required: readonly string[]): boolean {
  return required.length === 0 || required.some((permission) => hasPermission(authorities, permission));
}
