import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notificationService } from '../../core/services/notificationService';
import { API_URLS } from '../../core/constants/apiUrls';
import { ROUTES } from '../../core/constants/appConstants';
import { Role } from '../../core/enums/RoleEnum';
import { ADMIN, PERMISSION_ROWS, SLOW, body, ok, renderApp, server } from '../mocks/accessManagement';

describe('Role & Permission Management pages', () => {
  let cleanup = () => {};
  const user = userEvent.setup({ delay: null });
  beforeEach(() => notificationService.clear());
  afterEach(() => cleanup());

  it('lists roles; built-in ones cannot be edited or deleted', async () => {
    const app = renderApp(ROUTES.ROLES);
    cleanup = app.cleanup;
    const row = async (name: string) => within((await screen.findByText(name, {}, SLOW)).closest('tr')!);

    for (const name of ['Super Admin', 'Office admin']) {
      expect((await row(name)).getByText('Built-in')).toBeInTheDocument();
      expect((await row(name)).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
      expect((await row(name)).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    }
    await user.click((await row('Editor')).getByRole('button', { name: 'Delete' }));
    expect(app.calls.some((c) => c.method === 'delete')).toBe(false); // asks first
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(app.calls.find((c) => c.method === 'delete')?.url).toBe(`${API_URLS.ROLES}/12`));
  }, 30000);

  it('filters roles by kind on the server', async () => {
    const app = renderApp(ROUTES.ROLES);
    cleanup = app.cleanup;
    await screen.findByText('Editor', {}, SLOW);
    await user.click(screen.getByRole('combobox', { name: 'Kind' }));
    await user.click(await screen.findByRole('option', { name: 'Custom' }));
    await waitFor(() => expect(app.calls.filter((c) => c.url === API_URLS.ROLES).at(-1)?.params).toMatchObject({ isDefault: 'false', pageNo: 0 }));
  }, 30000);

  it('filters by creation time, sending whole days in the time zone of the user', async () => {
    const app = renderApp(ROUTES.ROLES);
    cleanup = app.cleanup;
    await screen.findByText('Editor', {}, SLOW);
    await user.click(screen.getByRole('button', { name: /^Created:/ }));
    await user.click(await screen.findByRole('button', { name: 'Today' }));
    const start = new Date().setHours(0, 0, 0, 0);
    const end = new Date().setHours(23, 59, 59, 999);
    await waitFor(() =>
      expect(app.calls.filter((c) => c.url === API_URLS.ROLES).at(-1)?.params).toMatchObject({ createdAtFrom: start, createdAtTo: end, pageNo: 0 }));
  }, 30000);

  it('creates a role that is never an Admin or Super Admin, then opens it to choose permissions', async () => {
    const app = renderApp(ROUTES.ROLE_NEW);
    cleanup = app.cleanup;
    await user.click(await screen.findByRole('button', { name: 'Create role' }, SLOW));
    expect(screen.getByText('Role name is required.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/role name/i), ' Reviewer ');
    await user.click(screen.getByRole('button', { name: 'Create role' }));
    expect(await screen.findByText('Permissions of this role', {}, SLOW)).toBeInTheDocument();
    const sent = app.calls.find((c) => c.method === 'post' && c.url === API_URLS.ROLES);
    expect(body(sent)).toEqual({ name: 'Reviewer', description: null });
  }, 30000);

  it('updates a role; an existing description cannot be cleared', async () => {
    const app = renderApp('/roles/12/edit');
    cleanup = app.cleanup;
    const description = await screen.findByLabelText(/description/i, {}, SLOW);
    await user.clear(description);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('A description can be changed, but not cleared.')).toBeInTheDocument();

    await user.type(description, 'Edits projects');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(app.calls.some((c) => c.method === 'put')).toBe(true));
    expect(body(app.calls.find((c) => c.method === 'put'))).toEqual({ id: 12, name: 'Editor', description: 'Edits projects' });
  }, 30000);

  it('adds and removes permissions after confirming; ones the user lacks cannot be added', async () => {
    const app = renderApp('/roles/12');
    cleanup = app.cleanup;
    const assigned = await screen.findByRole('checkbox', { name: /Read users/ }, SLOW);
    expect(assigned).toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Delete partner/ })).toBeDisabled(); // the user lacks delete-partner
    expect(screen.getByRole('button', { name: 'Save permissions' })).toBeDisabled();

    await user.click(assigned); // remove
    await user.click(screen.getByRole('checkbox', { name: /Read user\b/ })); // add
    await user.click(screen.getByRole('button', { name: 'Save permissions' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/Add: Read user.*Remove: Read users/s);
    expect(app.calls.some((c) => c.method === 'put')).toBe(false);
    await user.click(within(dialog).getByRole('button', { name: 'Save permissions' }));
    await waitFor(() => expect(app.calls.some((c) => c.method === 'put')).toBe(true));
    const sent = app.calls.find((c) => c.method === 'put');
    expect(sent?.url).toBe(`${API_URLS.ROLES}/12/permissions`);
    expect(body(sent)).toEqual([22]);
  }, 30000);

  it('selects and clears a whole group, leaving out permissions the user lacks', async () => {
    const extra = { id: 24, name: 'Export users', value: 'export-users', description: null };
    const app = renderApp('/roles/12', ADMIN, Role.ADMIN, (c) => (c.url === API_URLS.PERMISSIONS ? ok([...PERMISSION_ROWS, extra]) : server(c)));
    cleanup = app.cleanup;
    const users = within(await screen.findByRole('group', { name: 'Users permissions' }, SLOW));
    const all = users.getByRole('checkbox', { name: /^Users/ });
    expect(all).toHaveAttribute('data-indeterminate', 'true'); // only Read users is assigned

    await user.click(all);
    expect(users.getByRole('checkbox', { name: /Read users/ })).toBeChecked();
    expect(users.getByRole('checkbox', { name: /Read user\b/ })).toBeChecked();
    expect(users.getByRole('checkbox', { name: /Export users/ })).not.toBeChecked(); // the user lacks export-users
    expect(screen.getByRole('checkbox', { name: /^Partners/ })).toBeDisabled();

    await user.click(all);
    expect(users.getByRole('checkbox', { name: /Read users/ })).not.toBeChecked();
    expect(users.getByRole('checkbox', { name: /Read user\b/ })).not.toBeChecked();
  }, 30000);

  it('shows permissions read-only to users who may not assign them', async () => {
    const app = renderApp('/roles/12', ['read-roles']);
    cleanup = app.cleanup;
    expect(await screen.findByText('Read users', {}, SLOW)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(app.calls.some((c) => c.url === API_URLS.PERMISSIONS)).toBe(false);
  }, 30000);

  it('keeps built-in roles read-only, also when their pages are opened by URL', async () => {
    const details = renderApp('/roles/11');
    expect(await screen.findByText('Read user', {}, SLOW)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
    details.cleanup();

    const app = renderApp('/roles/11/edit');
    cleanup = app.cleanup;
    expect(await screen.findByText(/Built-in roles cannot be changed/, {}, SLOW)).toBeInTheDocument();
  }, 30000);

  it('shows why a role that is in use cannot be deleted', async () => {
    const message = 'Role is assigned to users; remove it from them first';
    const app = renderApp('/roles/12', ADMIN, Role.ADMIN, (c) =>
      c.method === 'delete' ? { status: 400, data: { status: 'error', code: '400', message } } : server(c));
    cleanup = app.cleanup;
    await user.click(await screen.findByRole('button', { name: 'Delete' }, SLOW));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  }, 30000);

  it('lists permissions, and needs read-permissions for it', async () => {
    const allowed = renderApp(ROUTES.PERMISSIONS);
    expect(await screen.findByText('delete-partner', {}, SLOW)).toBeInTheDocument();
    allowed.cleanup();

    const app = renderApp(ROUTES.PERMISSIONS, ['read-roles']);
    cleanup = app.cleanup;
    expect(await screen.findByText('Access denied', {}, SLOW)).toBeInTheDocument();
  }, 30000);
});
