import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { Report } from '../../shared/components/Report';
import type { ReportConfig, ReportParams } from '../../shared/components/Report';
import { makeJwt, makeUser, storeWithSession } from '../../setupTests';

interface Row {
  id: number;
  name: string;
  status: string;
}

const ROWS: Row[] = [
  { id: 1, name: 'Acme Foundation', status: 'ACTIVE' },
  { id: 2, name: 'Globex Aid', status: 'SUSPENDED' },
];

/** A fake server: always 25 records, returns ROWS for whatever page is asked. */
const fakeFetch = () =>
  jest.fn(async (params: ReportParams) => ({
    content: ROWS,
    currentPage: Number(params.pageNo),
    pageSize: Number(params.pageSize),
    totalPage: 3,
    totalRecord: 25,
  }));

function renderReport(config: ReportConfig<Row>, authorities: string[] = []) {
  const accessToken = makeJwt(3600, { authorities });
  return render(
    <Provider store={storeWithSession({ accessToken, user: makeUser() })}>
      <Report config={config} />
    </Provider>,
  );
}

const baseConfig = (fetch: ReturnType<typeof fakeFetch>): ReportConfig<Row> => ({
  title: 'Partners',
  fetch,
  columns: [
    { key: 'name', title: 'Name', sortable: true },
    { key: 'status', title: 'Status', type: 'badge' },
  ],
});

describe('Report', () => {
  it('loads the first page from the server and renders the rows', async () => {
    const fetch = fakeFetch();
    renderReport(baseConfig(fetch));

    expect(await screen.findByText('Acme Foundation')).toBeInTheDocument();
    expect(screen.getByText('Suspended')).toBeInTheDocument(); // badge text is humanized
    expect(fetch).toHaveBeenCalledWith({ pageNo: 0, pageSize: 10 }, expect.any(AbortSignal));
  });

  it('sends sort, page and search parameters to the server', async () => {
    const fetch = fakeFetch();
    renderReport({ ...baseConfig(fetch), search: { placeholder: 'Search...' } });
    await screen.findByText('Acme Foundation');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      { pageNo: 0, pageSize: 10, sortBy: 'name', sortDirection: 'ASC' }, expect.any(AbortSignal)));

    await userEvent.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(expect.objectContaining({ pageNo: 1 }), expect.any(AbortSignal)));

    // Typing alone calls nothing; Enter searches and goes back to the first page.
    const callsBefore = fetch.mock.calls.length;
    await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'acme');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(fetch).toHaveBeenCalledTimes(callsBefore);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      expect.objectContaining({ pageNo: 0, search: 'acme' }), expect.any(AbortSignal)));

    // The × button empties the box and shows the full list again without Enter.
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByRole('textbox', { name: 'Search' })).toHaveValue('');
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ search: expect.anything() }), expect.any(AbortSignal)));
    expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();

    // Deleting the text by hand does the same.
    await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'ac{Enter}');
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'ac' }), expect.any(AbortSignal)));
    await userEvent.clear(screen.getByRole('textbox', { name: 'Search' }));
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ search: expect.anything() }), expect.any(AbortSignal)));
  });

  it('hides actions the user has no permission for', async () => {
    const config: ReportConfig<Row> = {
      ...baseConfig(fakeFetch()),
      headerActions: [{ key: 'create', label: 'Create partner', permission: 'create-partner', onClick: jest.fn() }],
      rowActions: [
        { key: 'edit', label: 'Edit', permission: 'read-partners', onClick: jest.fn() },
        { key: 'delete', label: 'Delete', permission: 'delete-partner', onClick: jest.fn() },
      ],
    };
    renderReport(config, ['read-partners']);
    await screen.findByText('Acme Foundation');

    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create partner' })).not.toBeInTheDocument();
  });

  it('shows the export button only with the export permission of the list', async () => {
    const config = { ...baseConfig(fakeFetch()), exportPermission: 'export-partners' };
    const { unmount } = renderReport(config, ['read-partners', 'export-projects']);
    await screen.findByText('Acme Foundation');
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument();
    unmount();

    renderReport(config, ['export-partners']);
    expect(await screen.findByRole('button', { name: 'Export CSV' })).toBeInTheDocument();
  });

  it('leaves out the tools in hideTools and adds custom icon buttons', async () => {
    const onPrint = jest.fn();
    const config: ReportConfig<Row> = {
      ...baseConfig(fakeFetch()),
      search: {},
      filters: [{ key: 'name', label: 'Name filter', type: 'text' }],
      headerActions: [{ key: 'print', label: 'Print', icon: <svg />, variant: 'icon', onClick: onPrint }],
    };
    const tools = ['Filters', 'List view', 'Grid view', 'Refresh', 'Columns', 'Export CSV'];

    const { unmount } = renderReport(config);
    await screen.findByText('Acme Foundation');
    tools.forEach((name) => expect(screen.getByRole('button', { name })).toBeInTheDocument());
    expect(screen.getByRole('textbox', { name: 'Search' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(onPrint).toHaveBeenCalledTimes(1);
    unmount();

    renderReport({ ...config, hideTools: ['search', 'filters', 'view', 'refresh', 'columns', 'export'] });
    await screen.findByText('Acme Foundation');
    tools.forEach((name) => expect(screen.queryByRole('button', { name })).not.toBeInTheDocument());
    expect(screen.queryByRole('textbox', { name: 'Search' })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Name filter' })).toBeVisible(); // still reachable without its button
  });

  it('does not open the row when a control in a custom cell is clicked', async () => {
    const onView = jest.fn();
    const onToggle = jest.fn();
    const config = baseConfig(fakeFetch());
    renderReport({
      ...config,
      columns: [...config.columns, { key: 'active', title: 'Active', render: () => <input type="checkbox" role="switch" aria-label="Active" onChange={onToggle} /> }],
      rowActions: [{ key: 'view', label: 'View', onClick: onView }],
    }, []);
    await userEvent.click((await screen.findAllByRole('switch', { name: 'Active' }))[0]);

    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onView).not.toHaveBeenCalled();
  });

  it('runs the view action when a row is clicked, and shows no View button', async () => {
    const onView = jest.fn();
    renderReport({ ...baseConfig(fakeFetch()), rowActions: [{ key: 'view', label: 'View', onClick: onView }] }, []);
    await userEvent.click(await screen.findByText('Acme Foundation'));

    expect(onView).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'View' })).not.toBeInTheDocument();
  });

  it('asks for confirmation, runs the action, then reloads the page', async () => {
    const fetch = fakeFetch();
    const onDelete = jest.fn(() => Promise.resolve());
    renderReport(
      {
        ...baseConfig(fetch),
        rowActions: [{ key: 'delete', label: 'Delete', permission: 'delete-partner', confirm: 'Delete it?', onClick: onDelete }],
      },
      ['ROLE_SUPER_ADMIN'], // a Super Admin sees every action
    );
    await screen.findByText('Acme Foundation');

    await userEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Delete it?')).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirm' }));
    expect(onDelete).toHaveBeenCalledWith(ROWS[0]);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  });

  it('shows one shimmering placeholder row per row of the page while the first page loads, not the empty state', async () => {
    const pending = jest.fn(() => new Promise<never>(() => {}));
    renderReport({ ...baseConfig(fakeFetch()), fetch: pending });
    const body = await screen.findByRole('rowgroup', { name: 'Loading' });
    expect(body).toHaveAttribute('aria-busy', 'true');
    expect(within(body).getAllByRole('row')).toHaveLength(10); // the page size
    expect(screen.queryByText('No records found')).not.toBeInTheDocument();
  });

  it('shows the empty state and the server error', async () => {
    const empty = jest.fn(async () => ({ content: [], currentPage: 0, pageSize: 10, totalPage: 0, totalRecord: 0 }));
    const { unmount } = renderReport({ ...baseConfig(fakeFetch()), fetch: empty, emptyMessage: 'No partners yet' });
    expect(await screen.findByText('No partners yet')).toBeInTheDocument();
    unmount();

    const failing = jest.fn(() => Promise.reject(new Error('boom')));
    renderReport({ ...baseConfig(fakeFetch()), fetch: failing });
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
