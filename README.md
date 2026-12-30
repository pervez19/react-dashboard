# Partner Organization

Partner Organization Management frontend: React 18 + TypeScript + Vite app with Material Design (MUI), Redux Toolkit, and JWT authentication:
the access token is kept in memory and the refresh token in an HttpOnly cookie.

## Scripts

| Command             | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Dev server on http://localhost:5173   |
| `npm run build`     | Type-check + production build         |
| `npm run typecheck` | `tsc` in strict mode                  |
| `npm run lint`      | ESLint                                |
| `npm test`          | Jest + React Testing Library          |

Copy `.env.example` to `.env`, then configure the API in `.env` / `.env.production` (`VITE_API_BASE_URL`, must be HTTPS in production).
Everything prefixed `VITE_` ships to the browser: never put secrets there.

## Authentication lifecycle

| Step | What happens |
| ---- | ------------ |
| **Startup / reload** | `AuthProvider` tries to restore the session; guards show a skeleton until it settles. On reload it calls `/v1/auth/refresh-token` (the browser sends the refresh cookie), so the user stays signed in. |
| **Login** | `POST /v1/auth/signin` → `{ status, message, data: { uuid, name, email, token, roles: ["ROLE_ADMIN"], ... } }`. The access token and user go to Redux (memory). The refresh token is an HttpOnly cookie that scripts cannot read; `localStorage` only holds a flag (`auth.hasSession`), never a token. All tabs share the session. `NoAuthGuard` redirects to the page the user asked for, or `/dashboard`. |
| **API call** | The auth interceptor adds `Authorization: Bearer <token>`, only for our own API origin. A JWT that is about to expire is refreshed first. |
| **401** | One shared refresh (single-flight in `authService.refreshAccessToken`); every concurrent 401 waits on it (tabs take turns through a browser lock), then each request is retried once (`_retry`). Auth endpoints use `skipAuthRefresh`, so a refresh never triggers another refresh. |
| **Refresh fails** | Auth state is cleared once, a "session expired" notice is shown, and `AuthGuard` redirects to the login page (`/`). |
| **Logout** | `POST /v1/auth/logout` with the bearer token and the refresh cookie, so the server revokes both and deletes the cookie. Local state is cleared even if that call fails. |

## Current backend (authentication-services)

| Endpoint | Request | Response `data` |
| -------- | ------- | --------------- |
| `POST /v1/auth/signin` | `{ email, password }` | LoginResponseDTO (`token`, user fields, `roles`) + refresh cookie |
| `POST /v1/auth/refresh-token` | refresh cookie, no body | LoginResponseDTO + rotated refresh cookie |
| `POST /v1/auth/logout` | Bearer (optional) + refresh cookie | `null` |
| `POST /v1/auth/signup` | `{ name, email, password }` | UserDTO |

All responses are wrapped in `{ status: "success", message, data }`. Roles arrive as Spring authorities (`ROLE_ADMIN`) and are mapped to `Role.ADMIN`.
Every request also carries the gateway key header `gatewayKey` (`VITE_GATEWAY_API_KEY`).

The build adds a Content-Security-Policy to `index.html` (see `vite.config.ts`): only our own scripts run, and data can
only be sent to the API. The web server should also send the header `Content-Security-Policy: frame-ancestors 'none'`.

### What the backend must do (the frontend cannot enforce these)

- Refresh cookie: `HttpOnly; Secure; Path=/api/v1/auth`. `SameSite=Strict` when the site and API share a domain, else `None`.
- **Rotation + reuse detection**: if an already-used refresh token is presented, revoke the whole family.
  This requires server-side state, so the overall lifecycle is not fully stateless even though access tokens are.
- CSRF: the gateway requires the custom `gatewayKey` header, which another website can only send if CORS allows it.
- CORS: an exact `Access-Control-Allow-Origin` (never `*`) with `Access-Control-Allow-Credentials: true`.
- Authorise **every** endpoint by role. Frontend guards and hidden menu items are UX only.
- Short access-token TTL (5–15 min). Rate-limit login and refresh (the UI handles 429 with `Retry-After`).
- Serve over HTTPS with a strict Content-Security-Policy (`script-src 'self'`): in-memory tokens are safe from storage theft, but not from XSS.

## Structure

```
|-- public
|   |-- favicon.ico
|   `-- manifest.json
|-- src
|   |-- core
|   |   |-- guards
|   |   |   |-- AuthGuard.tsx
|   |   |   |-- NoAuthGuard.tsx
|   |   |   `-- RoleGuard.tsx
|   |   |-- interceptors
|   |   |   |-- authInterceptor.ts
|   |   |   `-- errorInterceptor.ts
|   |   |-- models
|   |   |   |-- User.ts
|   |   |   `-- Token.ts
|   |   |-- enums
|   |   |   |-- RoleEnum.ts
|   |   |   |-- StatusEnum.ts
|   |   |   |-- NotificationTypeEnum.ts
|   |   |   `-- ButtonTypeEnum.ts
|   |   |-- services
|   |   |   |-- apiService.ts
|   |   |   |-- authService.ts
|   |   |   |-- validationService.ts
|   |   |   `-- notificationService.ts
|   |   |-- components
|   |   |   |-- NotFound
|   |   |   |   `-- NotFound.tsx
|   |   |   |-- Skeleton
|   |   |   |   `-- Skeleton.tsx
|   |   |   |-- SideMenu
|   |   |   |   `-- SideMenu.tsx        # the only navigation: icon rail, expands on hover; theme + profile
|   |   |   |-- Notification
|   |   |   |   `-- Notification.tsx
|   |   |   `-- TooltipPopup
|   |   |       `-- TooltipPopup.tsx
|   |   |-- constants
|   |   |   |-- apiUrls.ts
|   |   |   |-- appConstants.ts
|   |   |   `-- env.ts                  # the only file that reads import.meta.env
|   |   |-- utils
|   |   |   |-- commonUtils.ts
|   |   |   |-- jwtUtils.ts
|   |   |   |-- validationUtils.ts
|   |   |   `-- roleUtils.ts
|   |   `-- providers
|   |       |-- AuthProvider.tsx
|   |       |-- AppProviders.tsx
|   |       |-- ThemeProvider.tsx
|   |       `-- NotificationProvider.tsx
|   |-- shared
|   |   |-- components
|   |   |   |-- Button
|   |   |   |   `-- Button.tsx
|   |   |   |-- Switch
|   |   |   |   `-- Switch.tsx
|   |   |   |-- Modal
|   |   |   |   `-- Modal.tsx
|   |   |   |-- EmptyState
|   |   |   |   `-- EmptyState.tsx
|   |   |   `-- FormField
|   |   |       `-- FormField.tsx
|   |   |-- hooks
|   |   |   |-- useAuth.ts
|   |   |   |-- useFormValidation.ts
|   |   |   |-- useApi.ts
|   |   |   |-- useTheme.ts
|   |   |   `-- useNotification.ts
|   |   `-- types
|   |       |-- sharedTypes.ts
|   |       |-- notificationTypes.ts
|   |       `-- buttonTypes.ts
|   |-- features
|   |   |-- auth
|   |   |   |-- components
|   |   |   |   |-- Login.tsx
|   |   |   |   `-- Register.tsx
|   |   |   `-- types
|   |   |       `-- authTypes.ts
|   |   |-- partner-dashboard           # /dashboard, the page after sign-in
|   |   |-- partners
|   |   |-- projects
|   |   |-- partner-projects            # assignments
|   |   |-- users                       # users, their roles and effective permissions
|   |   |-- roles                       # roles, role permissions, permission catalogue
|   |   `-- audit-logs                  # each: components / services / types
|   |-- layouts
|   |   |-- AuthLayout.tsx
|   |   `-- DashboardLayout.tsx
|   |-- store
|   |   |-- index.ts
|   |   `-- authStore.ts
|   |-- tests
|   |   |-- components
|   |   |   |-- App.test.tsx            # integration: login, reload, guards, sign out
|   |   |   |-- Button.test.tsx
|   |   |   |-- Notification.test.tsx
|   |   |   |-- SideMenu.test.tsx
|   |   |   |-- Switch.test.tsx
|   |   |   `-- TooltipPopup.test.tsx
|   |   |-- guards
|   |   |   `-- guards.test.tsx
|   |   |-- hooks
|   |   |   |-- useAuth.test.ts
|   |   |   `-- useNotification.test.ts
|   |   |-- interceptors
|   |   |   |-- authInterceptor.test.ts
|   |   |   `-- errorInterceptor.test.ts
|   |   |-- mocks
|   |   |   `-- env.ts                  # replaces core/constants/env.ts in Jest
|   |   |-- services
|   |   |   |-- authService.test.ts
|   |   |   `-- notificationService.test.ts
|   |   |-- store
|   |   |   `-- authStore.test.ts
|   |   `-- utils
|   |       |-- jwtUtils.test.ts
|   |       `-- roleUtils.test.ts
|   |-- App.tsx
|   |-- index.tsx
|   |-- react-app-env.d.ts
|   |-- routes.tsx
|   `-- setupTests.ts                   # shared test helpers (mockApi, loginBody, ...)
|-- assets
|   |-- images
|   |-- fonts
|   |-- icons
|   `-- styles
|       |-- globals.css
|       |-- variables.css
|       |-- utilities.css
|       `-- themes.css
|-- .env.example                        # copy to .env (git-ignored)
|-- .env.production
|-- index.html                          # Vite requires it in the project root
|-- package.json
|-- tsconfig.json
|-- eslint.config.js
|-- vite.config.ts
|-- jest.config.js
|-- jest.setup.ts
`-- README.md
```

Differences from the originally requested structure:

- `VerifyEmail.tsx` and `authVerificationService.ts` are not included, because email verification is not required.
- `themeTypes.ts` and `apiTypes.ts` are not under `features/auth/types`. Those types are app-wide, so they live in `shared/types/sharedTypes.ts`.
- `index.html` is in the project root, not `public/`, because Vite requires it there.
- Added: `core/constants/env.ts` and extra test folders (`guards`, `interceptors`, `store`, `mocks`).

### Layers

```
src/core        infrastructure: guards, interceptors, services, models, enums, constants, utils, providers, app-chrome components
src/shared      reusable UI (Button, Switch, Modal, EmptyState, FormField, PageHeader, Report), hooks, types
src/features    auth and the Partner Organization modules: components, services, types
src/layouts     AuthLayout (login, register), DashboardLayout (side menu + page)
src/store       Redux store + auth slice
src/tests       unit + integration tests (HTTP faked at the Axios adapter; real interceptors)
assets/styles   global CSS (MUI's theme handles component styling)
```

**Pages:** the base URL `/` is the login page; guests can open only `/` and `/register`, every other URL redirects to login. After sign-in the
user lands on `/dashboard`. Report pages (Partners, Projects, Assignments, Audit Logs, Users, Roles, Permissions) all have one `PageHeader`
(title + short description) followed by a `Report` (search, filters, actions, table).

Notifications live in `notificationService`, a small framework-free queue. Interceptors can notify without React,
and React reads the queue with `useSyncExternalStore`.
