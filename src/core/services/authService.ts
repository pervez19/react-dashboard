import { apiService } from './apiService';
import { API_URLS } from '../constants/apiUrls';
import { isRole, type Role } from '../enums/RoleEnum';
import { ApiError } from '../interceptors/errorInterceptor';
import { isNonEmptyString } from '../utils/commonUtils';
import type { User } from '../models/User';
import type { AuthSession, LoginRequest, RefreshResponse, RegisterRequest } from '../models/Token';

// Auth endpoints never trigger a refresh themselves (prevents refresh loops) and report errors to the caller.
const AUTH_CALL = { skipAuthRefresh: true, skipErrorNotification: true } as const;

/** Every backend response: `{ status: "success" | ..., message, data }`. */
interface ApiEnvelope {
  status?: unknown;
  message?: unknown;
  data?: unknown;
}

/** `data` of /signin and /refresh-token (LoginResponseDTO). */
interface RawLoginData {
  uuid?: unknown;
  accountId?: unknown;
  name?: unknown;
  email?: unknown;
  token?: unknown;
    roles?: unknown;
  permissions?: unknown;
}

const invalid = (what: string) => new ApiError(`Received an invalid ${what}.`, 0, 'INVALID_RESPONSE');

function unwrap(body: unknown): unknown {
  const envelope = body as ApiEnvelope | null;
  if (!envelope || typeof envelope !== 'object' || envelope.status !== 'success') {
    const message = isNonEmptyString(envelope?.message) ? envelope.message : 'The request was not successful.';
    throw new ApiError(message, 0, 'UNSUCCESSFUL_RESPONSE');
  }
  return envelope.data;
}

const toStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

/** Spring authorities ("ROLE_ADMIN") → app roles (Role.ADMIN). Unknown roles are dropped. */
const toRoles = (value: unknown): Role[] => toStringList(value).map((r) => r.replace(/^ROLE_/, '')).filter(isRole);

// Trust boundary: validate what the server returns before it reaches app state.
function parseLoginData(body: unknown): AuthSession {
  const d = unwrap(body) as RawLoginData | null;
  if (!d || !isNonEmptyString(d.uuid) || !isNonEmptyString(d.email)) throw invalid('user profile');
  if (!isNonEmptyString(d.token)) throw invalid('access token');

  const user: User = {
    id: d.uuid,
    accountId: isNonEmptyString(d.accountId) ? d.accountId : undefined,
    email: d.email,
    name: isNonEmptyString(d.name) ? d.name : d.email,
    roles: toRoles(d.roles),
    permissions: toStringList(d.permissions),
  };
  return { accessToken: d.token, user };
}

/**
 * The refresh token itself is an HttpOnly cookie: scripts (and so XSS) can't read it, the browser sends it.
 * This flag only remembers that a session may exist. It avoids a pointless refresh call for guests, and keeps the
 * user signed out after a reload when the logout call could not reach the server to delete the cookie.
 */
const SESSION_KEY = 'auth.hasSession';
export const sessionHint = {
  exists(): boolean {
    try {
      return localStorage.getItem(SESSION_KEY) !== null;
    } catch {
      return false; // storage disabled (e.g. strict privacy mode): behaves like "no session"
    }
  },
  set(): void {
    try {
      localStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Can't persist: the user signs in again after a reload.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // nothing stored
    }
  },
};

/**
 * All tabs share one refresh cookie, and the server treats a second use of it as theft (every session is revoked).
 * So tabs take turns: the next one sends the cookie the previous one received.
 */
const oneTabAtATime = <T>(refresh: () => Promise<T>): Promise<T> =>
  'locks' in navigator ? (navigator.locks.request('auth-refresh', refresh) as Promise<T>) : refresh();

let refreshInFlight: Promise<RefreshResponse> | null = null;

export const authService = {
  async login(credentials: LoginRequest): Promise<AuthSession> {
    const session = parseLoginData(
      await apiService.post<unknown>(API_URLS.AUTH.LOGIN, credentials, AUTH_CALL),
    );
    sessionHint.set();
    return session;
  },

  /** Creates an account. The user signs in afterwards (no auto-login, no email verification). */
  async register(request: RegisterRequest): Promise<void> {
    unwrap(await apiService.post<unknown>(API_URLS.AUTH.REGISTER, request, AUTH_CALL));
  },

  /**
   * Revokes the access token (sent by the auth interceptor) and the refresh token (cookie) on the server.
   * The session flag is removed first, so the user stays signed out even if the call fails.
   */
  async logout(): Promise<void> {
    sessionHint.clear();
    await apiService.post<unknown>(API_URLS.AUTH.LOGOUT, undefined, AUTH_CALL);
  },

  /**
   * The browser sends the refresh cookie and stores the rotated one from the response.
   * Single-flight: every concurrent caller (startup, StrictMode double effects, parallel 401s) shares one
   * request, because two parallel refreshes would look like token reuse and revoke all sessions.
   */
  refreshAccessToken(): Promise<RefreshResponse> {
    if (!sessionHint.exists()) return Promise.reject(new ApiError('No active session.', 401, 'NO_REFRESH_TOKEN'));
    refreshInFlight ??= oneTabAtATime(() => apiService.post<unknown>(API_URLS.AUTH.REFRESH, undefined, AUTH_CALL))
      .then(parseLoginData)
      .catch((e: unknown) => {
        sessionHint.clear(); // expired / revoked / reused: the session can't be recovered
        throw e;
      })
      .finally(() => {
        refreshInFlight = null;
      });
    return refreshInFlight;
  },

  /** Not used by the current backend (refresh already returns the user). Kept for APIs that omit it. */
  async getCurrentUser(accessToken?: string): Promise<User> {
    const body = await apiService.get<unknown>(API_URLS.AUTH.ME, {
      ...AUTH_CALL,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    });
    const u = unwrap(body) as Partial<Record<keyof User, unknown>> | null;
    if (!u || !isNonEmptyString(u.id) || !isNonEmptyString(u.email)) throw invalid('user profile');
    return {
      id: u.id,
      email: u.email,
      name: isNonEmptyString(u.name) ? u.name : u.email,
      roles: toRoles(u.roles),
      permissions: toStringList(u.permissions),
    };
  },

  /** Restores the session on startup / page reload from the refresh cookie. Returns null when there is none. */
  async checkAuthentication(): Promise<AuthSession | null> {
    try {
      const { accessToken, user } = await authService.refreshAccessToken();
      return { accessToken, user: user ?? (await authService.getCurrentUser(accessToken)) };
    } catch {
      return null;
    }
  },
};
