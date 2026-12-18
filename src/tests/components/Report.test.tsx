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
    page: Number(params.page),
    size: Number(params.size),
    totalElements: 25,
    totalPages: 3,
    first: params.page === 0,
    last: false,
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
    expect(fetch).toHaveBeenCalledWith({ page: 0, size: 10 }, expect.any(AbortSignal));
  });

  it('sends sort, page and search parameters to the server', async () => {
    const fetch = fakeFetch();
    renderReport({ ...baseConfig(fetch), search: { placeholder: 'Search...' } });
    await screen.findByText('Acme Foundation');

    await userEvent.click(screen.getByRole('button', { name: 'Name' }));
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      { page: 0, size: 10, sortBy: 'name', sortDirection: 'ASC' }, expect.any(AbortSignal)));

    await userEvent.click(screen.getByRole('button', { name: 'Go to next page' }));
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)));

    await userEvent.type(screen.getByRole('textbox', { name: 'Search' }), 'acme');
    // Search is debounced and goes back to the first page.
    await waitFor(() => expect(fetch).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, search: 'acme' }), expect.any(AbortSignal)));
  });

  it('hides actions the user has no permission for', async () => {
    const config: ReportConfig<Row> = {
      ...baseConfig(fakeFetch()),
      headerActions: [{ key: 'create', label: 'Create partner', permission: 'create-partner', onClick: jest.fn() }],
      rowActions: [
        { key: 'view', label: 'View', permission: 'read-partners', onClick: jest.fn() },
        { key: 'delete', label: 'Delete', permission: 'delete-partner', onClick: jest.fn() },
      ],
    };
    renderReport(config, ['read-partners']);
    await screen.findByText('Acme Foundation');

    expect(screen.getAllByRole('button', { name: 'View' })).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create partner' })).not.toBeInTheDocument();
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

  it('shows the empty state and the server error', async () => {
    const empty = jest.fn(async () => ({ content: [], page: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true }));
    const { unmount } = renderReport({ ...baseConfig(fakeFetch()), fetch: empty, emptyMessage: 'No partners yet' });
    expect(await screen.findByText('No partners yet')).toBeInTheDocument();
    unmount();

    const failing = jest.fn(() => Promise.reject(new Error('boom')));
    renderReport({ ...baseConfig(fakeFetch()), fetch: failing });
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
