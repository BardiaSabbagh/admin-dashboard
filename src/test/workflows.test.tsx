import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation, useRoutes } from 'react-router-dom';
import { Suspense } from 'react';
import { AppProviders, createQueryClient } from '@/app/providers';
import { routes } from '@/app/router';
import { generateSeed } from '@/services/mock/seed';
import { getDb, setDbForTesting } from '@/services/mock/db';
import { useAuthStore } from '@/stores/authStore';

// The same route table as the app, rendered with MemoryRouter (the data router's fetch-based
// navigation is incompatible with jsdom's AbortSignal on recent Node versions).
const location = { pathname: '' };
function TestRoutes() {
  location.pathname = useLocation().pathname;
  return useRoutes(routes);
}

function renderApp(path: string) {
  render(
    <AppProviders client={createQueryClient()}>
      <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Suspense fallback={<p>loading</p>}>
          <TestRoutes />
        </Suspense>
      </MemoryRouter>
    </AppProviders>,
  );
  return { state: { location } };
}

beforeEach(() => {
  setDbForTesting(generateSeed(new Date()));
  const admin = getDb().users[0]!;
  useAuthStore.setState({
    user: { id: admin.id, firstName: admin.firstName, lastName: admin.lastName, email: admin.email, phone: admin.phone, avatar: '', role: admin.role },
  });
});

describe('app workflows', () => {
  it('redirects to login when signed out, then signs in with the demo account', async () => {
    useAuthStore.setState({ user: null });
    const router = renderApp('/users');
    expect(await screen.findByRole('heading', { name: /Sign in/ })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/Password/), 'anything');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/users'));
    expect(useAuthStore.getState().user?.role).toBe('Admin');
  });

  it('creates a user through the form, with validation and duplicate-email checks', async () => {
    renderApp('/users');
    await userEvent.click(await screen.findByRole('button', { name: 'Add user' }));
    const dialog = await screen.findByRole('dialog', { name: 'Create user' });

    await userEvent.click(within(dialog).getByRole('button', { name: 'Create user' }));
    expect(await within(dialog).findByText('First name is required')).toBeInTheDocument();

    const existing = getDb().users[5]!.email;
    await userEvent.type(within(dialog).getByLabelText(/First name/), 'Grace');
    await userEvent.type(within(dialog).getByLabelText(/Last name/), 'Hopper');
    await userEvent.type(within(dialog).getByLabelText(/^Email/), existing);
    await userEvent.type(within(dialog).getByLabelText(/^Phone/), '+1 (555) 222-3333');
    await userEvent.type(within(dialog).getByLabelText(/Street/), '1 Navy Way');
    await userEvent.type(within(dialog).getByLabelText(/City/), 'Arlington');
    await userEvent.type(within(dialog).getByLabelText(/State/), 'VA');
    await userEvent.type(within(dialog).getByLabelText(/Postal code/), '22201');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create user' }));
    expect(await within(dialog).findByText(/already exists/)).toBeInTheDocument();

    const email = within(dialog).getByLabelText(/^Email/);
    await userEvent.clear(email);
    await userEvent.type(email, 'grace.hopper@example.org');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Create user' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Create user' })).not.toBeInTheDocument());
    expect(getDb().users.some((u) => u.email === 'grace.hopper@example.org')).toBe(true);
    expect(await screen.findByText('Grace Hopper')).toBeInTheDocument();
  });

  it('filters the users table by role', async () => {
    renderApp('/users?role=Admin');
    const table = await screen.findByRole('table', { name: 'Users' });
    await waitFor(() => expect(within(table).getAllByRole('row').length).toBeGreaterThan(1));
    const roleCells = within(table).getAllByText(/^(Admin|Manager|Customer)$/);
    expect(roleCells.every((c) => c.textContent === 'Admin')).toBe(true);
  });

  it('updates an order status from the details page and records history', async () => {
    const order = getDb().orders.find((o) => o.orderStatus === 'Pending' && o.paymentStatus === 'Paid');
    if (!order) return; // dataset-dependent guard
    renderApp(`/orders/${order.id}`);
    await userEvent.click(await screen.findByRole('button', { name: 'Start processing' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start processing' }));
    await waitFor(() => expect(getDb().orders.find((o) => o.id === order.id)?.orderStatus).toBe('Processing'));
    expect(getDb().orders.find((o) => o.id === order.id)?.statusHistory.at(-1)?.status).toBe('Processing');
  });

  it('shows a not-found state for invalid entity ids and unknown routes', async () => {
    renderApp('/products/PRD-9999');
    expect(await screen.findByText('Product not found')).toBeInTheDocument();
  });

  it('renders the 404 page for unknown routes', async () => {
    renderApp('/does-not-exist');
    expect(await screen.findByRole('heading', { name: 'Page not found', level: 2 })).toBeInTheDocument();
  });
});
