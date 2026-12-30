import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notificationService } from '../../core/services/notificationService';
import { API_URLS } from '../../core/constants/apiUrls';
import { ROUTES } from '../../core/constants/appConstants';
import { Role } from '../../core/enums/RoleEnum';
import { ADMIN, SLOW, body, ok, renderApp, server } from '../mocks/accessManagement';

describe('User Management pages', () => {
  let cleanup = () => {};
  const user = userEvent.setup({ delay: null });
  beforeEach(() => notificationService.clear());
  afterEach(() => cleanup());

  it('lists users with role names; hides actions on a Super Admin and on deleting yourself', async () => {
    const app = renderApp(ROUTES.USERS);
    cleanup = app.cleanup;
    const row = async (name: RegExp) => within((await screen.findByText(name, {}, SLOW)).closest('tr')!);

    expect((await row(/Olive Owner/)).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect((await row(/Olive Owner/)).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect((await row(/Ada Lovelace/)).getByRole('button', { name: 'Edit' })).toBeInTheDocument();
    expect((await row(/Ada Lovelace/)).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(await (await row(/Bob Brown/)).findByText('Office admin')).toBeInTheDocument();

    await user.click((await row(/Bob Brown/)).getByRole('button', { name: 'Delete' }));
    expect(app.calls.some((c) => c.method === 'delete')).toBe(false); // asks first
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(app.calls.find((c) => c.method === 'delete')?.url).toBe(`${API_URLS.USERS}/3`));
  }, 30000);

  it('filters users by role on the server', async () => {
    const app = renderApp(ROUTES.USERS);
    cleanup = app.cleanup;
    await screen.findByText(/Bob Brown/, {}, SLOW);
    await user.click(screen.getByRole('combobox', { name: 'Role' }));
    await user.click(await screen.findByRole('option', { name: 'Editor' }));
    await waitFor(() => expect(app.calls.filter((c) => c.url === API_URLS.USERS).at(-1)?.params).toMatchObject({ roleId: '12', pageNo: 0 }));
  }, 30000);

  it('deactivates with the switch after confirming; locked for yourself and the Super Admin', async () => {
    const app = renderApp(ROUTES.USERS);
    cleanup = app.cleanup;
    const row = async (name: RegExp) => within((await screen.findByText(name, {}, SLOW)).closest('tr')!);
    for (const name of [/Olive Owner/, /Ada Lovelace/]) {
      expect((await row(name)).getByRole('switch')).toBeDisabled();
    }
    expect((await row(/Bob Brown/)).getByRole('switch')).toBeChecked();
    await user.click((await row(/Bob Brown/)).getByRole('switch'));
    expect(app.calls.some((c) => c.method === 'put')).toBe(false); // asks first
    await user.click(await screen.findByText(/^Deactivate Bob Brown\?/));
    expect(app.calls.some((c) => c.url === `${API_URLS.USERS}/3`)).toBe(false); // the row behind the dialog did not open
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(app.calls.find((c) => c.method === 'put')?.url).toBe(`${API_URLS.USERS}/3/deactivate`));
  }, 30000);

  it('activates an inactive user from the details page and shows the new status', async () => {
    let enabled = false;
    const app = renderApp('/users/3', ADMIN, Role.ADMIN, (c) => {
      if (c.method === 'put' && c.url === `${API_URLS.USERS}/3/activate`) enabled = true;
      return c.url === `${API_URLS.USERS}/3`
        ? ok({ id: 3, name: 'Bob Brown', email: 'bob@example.com', roles: [], roleIds: [], enabled, createdAt: 1734500000000 })
        : server(c);
    });
    cleanup = app.cleanup;
    expect(await screen.findByText('Inactive', {}, SLOW)).toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: /^Active status/ }));
    expect(await screen.findByText('Active')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: /^Active status/ })).toBeChecked();
  }, 30000);

  it('moves the switch back when the change could not be saved', async () => {
    let refuse = () => {};
    const app = renderApp('/users/3', ADMIN, Role.ADMIN, (c) =>
      c.method === 'put' ? new Promise((resolve) => { refuse = () => resolve({ status: 500 }); }) : server(c));
    cleanup = app.cleanup;
    const control = await screen.findByRole('switch', { name: /^Active status/ }, SLOW);
    await user.click(control);
    await user.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(control).not.toBeChecked()); // moves before the server answers
    await waitFor(() => expect(app.calls.some((c) => c.method === 'put')).toBe(true));
    refuse();
    await waitFor(() => expect(control).toBeChecked());
  }, 30000);

  it('locks the switch of the Super Admin even for the Super Admin', async () => {
    const app = renderApp('/users/1', ADMIN, Role.SUPER_ADMIN);
    cleanup = app.cleanup;
    expect(await screen.findByRole('switch', { name: /^Active status/ }, SLOW)).toBeDisabled();
  }, 30000);

  it('filters by creation time, sending whole days in the time zone of the user', async () => {
    const app = renderApp(ROUTES.USERS);
    cleanup = app.cleanup;
    await screen.findByText(/Bob Brown/, {}, SLOW);
    await user.click(screen.getByRole('button', { name: /^Created:/ }));
    await user.click(await screen.findByRole('button', { name: 'Today' }));
    const start = new Date().setHours(0, 0, 0, 0);
    const end = new Date().setHours(23, 59, 59, 999);
    await waitFor(() =>
      expect(app.calls.filter((c) => c.url === API_URLS.USERS).at(-1)?.params).toMatchObject({ createdAtFrom: start, createdAtTo: end, pageNo: 0 }));
  }, 30000);

  it('sends users without the permission to the access-denied page, without calling the API', async () => {
    const app = renderApp(ROUTES.USERS, ['read-partners']);
    cleanup = app.cleanup;
    expect(await screen.findByText('Access denied', {}, SLOW)).toBeInTheDocument();
    expect(app.calls.some((c) => c.url === API_URLS.USERS)).toBe(false);
  }, 30000);

  it('validates and creates a user; the Super Admin role is not offered', async () => {
    const app = renderApp(ROUTES.USER_NEW);
    cleanup = app.cleanup;
    expect(await screen.findByRole('checkbox', { name: /Editor/ }, SLOW)).toBeEnabled();
    expect(screen.queryByRole('checkbox', { name: /Super Admin/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create user' }));
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
    expect(app.calls.some((c) => c.method === 'post' && c.url === API_URLS.USERS)).toBe(false);

    await user.type(screen.getByLabelText(/full name/i), ' New Person ');
    await user.type(screen.getByLabelText(/email/i), 'new@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'Secret123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Secret123');
    await user.click(screen.getByRole('checkbox', { name: /Editor/ }));
    await user.click(screen.getByRole('button', { name: 'Create user' }));

    await waitFor(() => expect(app.calls.some((c) => c.method === 'post' && c.url === API_URLS.USERS)).toBe(true));
    expect(body(app.calls.find((c) => c.method === 'post' && c.url === API_URLS.USERS))).toEqual({
      name: 'New Person', email: 'new@example.com', password: 'Secret123', roleIds: [12],
    });
  }, 30000);

  it('changes the roles of a user only after confirming, and sends the exact new list', async () => {
    const app = renderApp('/users/3/edit');
    cleanup = app.cleanup;
    const current = await screen.findByRole('checkbox', { name: /Office admin/ }, SLOW);
    expect(current).toBeChecked();
    await user.click(current); // remove
    await user.click(screen.getByRole('checkbox', { name: /Editor/ })); // add
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/Add: Editor.*Remove: Office admin.*signed out/s);
    expect(app.calls.some((c) => c.method === 'put')).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: 'Save roles' }));
    await waitFor(() => expect(app.calls.some((c) => c.method === 'patch')).toBe(true));
    const setRoles = app.calls.find((c) => c.method === 'put');
    expect(setRoles?.url).toBe(`${API_URLS.USERS}/3/roles`);
    expect(body(setRoles)).toEqual([12]);
    expect(body(app.calls.find((c) => c.method === 'patch'))).toEqual({ name: 'Bob Brown', email: 'bob@example.com' });
  }, 30000);

  it('saves nothing else when the backend refuses the roles', async () => {
    const app = renderApp('/users/3/edit', ADMIN, Role.ADMIN, (c) => (c.method === 'put' ? { status: 403 } : server(c)));
    cleanup = app.cleanup;
    await user.click(await screen.findByRole('checkbox', { name: /Editor/ }, SLOW));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Save roles' }));
    expect(await screen.findByText(/You can only assign roles whose permissions/)).toBeInTheDocument();
    expect(app.calls.some((c) => c.method === 'patch')).toBe(false);
  }, 30000);

  it('does not let an admin change their own roles or edit a Super Admin', async () => {
    const own = renderApp('/users/2/edit');
    expect(await screen.findByRole('checkbox', { name: /Editor/ }, SLOW)).toBeDisabled();
    own.cleanup();

    const app = renderApp('/users/1/edit');
    cleanup = app.cleanup;
    expect(await screen.findByText(/Only a Super Admin can change/, {}, SLOW)).toBeInTheDocument();
  }, 30000);

  it('lists only the Super Admin and Admin roles when editing the Super Admin', async () => {
    const app = renderApp('/users/1/edit', ADMIN, Role.SUPER_ADMIN);
    cleanup = app.cleanup;
    expect(await screen.findByRole('checkbox', { name: /Super Admin/ }, SLOW)).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Office admin/ })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /Editor/ })).not.toBeInTheDocument();
  }, 30000);

  it('shows the server message when saving fails', async () => {
    const app = renderApp('/users/3/edit', ADMIN, Role.ADMIN, (c) =>
      c.method === 'patch' ? { status: 400, data: { status: 'error', code: '400', message: 'Email Already exist !!' } } : server(c));
    cleanup = app.cleanup;
    await user.click(await screen.findByRole('button', { name: 'Save changes' }, SLOW));
    expect(await screen.findByText('Email Already exist !!')).toBeInTheDocument();
  }, 30000);

  it('shows the effective permissions of all roles together, and which role gives each', async () => {
    const app = renderApp('/users/3', ADMIN, Role.ADMIN, (c) =>
      c.url === `${API_URLS.USERS}/3` ? ok({ id: 3, name: 'Bob Brown', email: 'bob@example.com', roles: ['ROLE_ADMIN', 'ROLE_MODERATOR'], roleIds: [11, 12], enabled: true, createdAt: 1734500000000 }) : server(c));
    cleanup = app.cleanup;
    expect(await screen.findByText('From Office admin, Editor', {}, SLOW)).toBeInTheDocument(); // Read users
    expect(screen.getByText('From Office admin')).toBeInTheDocument(); // Read user
    expect(screen.queryByText('Delete partner')).not.toBeInTheDocument();
  }, 30000);
});
