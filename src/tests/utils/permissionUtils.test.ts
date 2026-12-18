import { getAuthorities, hasAnyPermission, hasPermission } from '../../core/utils/permissionUtils';
import { makeJwt } from '../../setupTests';

describe('permissionUtils', () => {
  it('reads the authorities claim of the access token', () => {
    const token = makeJwt(3600, { authorities: ['ROLE_ADMIN', 'read-partners', 42] });
    expect(getAuthorities(token)).toEqual(['ROLE_ADMIN', 'read-partners']); // non-strings are dropped
  });

  it('returns no authorities for a missing or unreadable token', () => {
    expect(getAuthorities(null)).toEqual([]);
    expect(getAuthorities('not-a-jwt')).toEqual([]);
    expect(getAuthorities(makeJwt(3600))).toEqual([]);
  });

  it('grants a permission only when the user has it', () => {
    expect(hasPermission(['read-partners'], 'read-partners')).toBe(true);
    expect(hasPermission(['read-partners'], 'delete-partner')).toBe(false);
  });

  it('lets a Super Admin pass every check, like the backend', () => {
    expect(hasPermission(['ROLE_SUPER_ADMIN'], 'delete-partner')).toBe(true);
  });

  it('treats an empty requirement as no restriction', () => {
    expect(hasAnyPermission([], [])).toBe(true);
    expect(hasAnyPermission(['read-projects'], ['read-partners', 'read-projects'])).toBe(true);
    expect(hasAnyPermission(['read-projects'], ['read-partners'])).toBe(false);
  });
});
