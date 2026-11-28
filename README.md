# Commerce Admin Dashboard

A production-style **admin dashboard for an electronics e-commerce business**, built with React 18, TypeScript and Vite.
It covers users, orders, products, analytics and settings, with light and dark themes and a responsive layout.

> **Frontend-only project.** All data comes from an in-browser **mock API** backed by deterministic seed data and
> `localStorage`. There is no server, database or real authentication. The service layer is designed so a real REST
> backend can be plugged in later (see [Backend integration](#14-future-backend-integration-guide)).

---

## 1. Project overview

| Area | What you can do |
| --- | --- |
| **Dashboard** | KPI cards (revenue, orders, customers, AOV) with period-over-period change, revenue chart with previous-period comparison, order-status donut, sortable/searchable recent orders, top sellers, low-stock alerts. Everything follows the date-range filter. |
| **Users** | Search (name / email / phone), filter (role, status), sort, paginate, create, edit, delete, activate / deactivate / suspend, change role. Detail page with contact info, totals, recent orders and an activity timeline. |
| **Orders** | Search (ID / customer), filter (order status, payment status, date range), sort, paginate, CSV export. Detail page with items, financial summary, customer info, status workflow with confirmation and full status history. |
| **Products** | Table **and** grid views, search (name / SKU), filters (category, brand, status, stock level), sort (price, stock, date, name), CRUD with image upload, stock management (add / remove / set), category management, archive. |
| **Analytics** | Revenue, order, customer and product analytics with daily / weekly / monthly / yearly intervals, date ranges, and six CSV reports. |
| **Settings** | General store settings (currency and timezone apply app-wide), profile, notification preferences, appearance (light / dark / system), demo password change, demo-data controls. |
| **Global** | Collapsible sidebar (state persisted), mobile drawer, header search across users / orders / products (`/` shortcut, keyboard navigation), notifications with unread badge and mark read / mark all read, profile menu with logout, toasts, error boundary, 404 and "entity not found" pages. |

## 2. Main features

- **Real interactions on a consistent dataset.** About 80 users, 36 products, 8 categories and ~1,000 orders over 24 months, all cross-referenced.
- **Derived statistics.** Every KPI, chart and customer total is calculated from the orders dataset by pure functions in
  `src/features/analytics/services/metrics.ts`. Nothing is hardcoded.
- **Business rules:**
  - Revenue counts only orders that are **Paid and not Cancelled**.
  - Order status moves forward only: `Pending → Processing → Shipped → Delivered`, and `Pending/Processing → Cancelled`. Processing and Shipped require a captured payment.
  - Cancelling an order returns its items to stock and refunds a paid order. Every change goes into the order's status history.
  - Users who have orders, and products referenced by orders, can't be deleted. Deactivate or archive them instead. Categories can be deleted only when empty.
  - Emails and SKUs must be unique. Stock can't go negative. Dropping to or below the low-stock threshold creates a notification.
- **URL-driven list state.** Search, filters, sort, page and view mode live in the query string, so they survive refresh and can be shared.
- **Accessibility.** Semantic landmarks, skip link, labelled controls, `aria-sort` on tables, focus-trapped modals (Escape closes, focus is restored), keyboard-operable menus and search, visible focus rings, `prefers-reduced-motion` support.
- **Theming.** Design tokens as CSS variables mapped into Tailwind. Light, dark and system modes persist, and an inline script applies the theme before first paint so the wrong theme never flashes.

## 3. Technology stack

| Concern | Library |
| --- | --- |
| UI | React 18.3, TypeScript 5.7 (strict + `noUncheckedIndexedAccess`) |
| Build | Vite 5.4 |
| Styling | Tailwind CSS 3.4, CSS variables, Inter font |
| Routing | React Router 6.28 (lazy-loaded routes) |
| Server state | TanStack Query 5 |
| Client state | Zustand 4.5 (theme, sidebar, session, toasts) |
| HTTP | Axios (REST implementations for a future backend) |
| Forms | React Hook Form 7 + Zod 3 |
| Charts | Recharts 2.15 |
| Icons / dates | Lucide React, date-fns 3 |
| Testing | Vitest 2, React Testing Library 16, Playwright 1.49 |
| Quality | ESLint 9 (typescript-eslint, react-hooks), Prettier |

## 4. Screenshots

There are no screenshots in the repository yet. To add them:

1. Run `npm run dev` and sign in.
2. Capture the Dashboard, Orders → order detail, Products (grid view), Analytics and Settings in light and dark themes.
3. Save them to `docs/screenshots/` (for example `dashboard-light.png`) and reference them here:

```md
![Dashboard](docs/screenshots/dashboard-light.png)
```

## 5. Installation

Requirements: **Node.js 18.18+** (tested with Node 26) and npm 9+.

```bash
npm install
cp .env.example .env        # optional, defaults work without it
```

## 6. Development

```bash
npm run dev                 # http://localhost:5173
```

Sign in with **`alex.morgan@example.com`** and any password. Any Admin or Manager email from the Users list also works.
This is a demo login: the password isn't checked or stored.

Other scripts:

```bash
npm run lint                # ESLint
npm run format              # Prettier
```

## 7. Production build

```bash
npm run build               # type-checks (tsc -b) and builds to dist/
npm run preview             # serves dist/ locally
```

The output is a static single-page app. When you deploy it, configure the host to serve `index.html` for unknown paths (SPA fallback).

## 8. Tests

```bash
npm run typecheck           # TypeScript only
npm run test                # Vitest unit + component + workflow tests
npm run test:e2e            # Playwright end-to-end tests (starts a dev server on :4173)
```

Playwright uses its bundled Chromium by default. Install it once with `npx playwright install chromium`, or use a
browser that's already installed:

```bash
PW_CHANNEL=msedge npm run test:e2e        # macOS/Linux
$env:PW_CHANNEL="msedge"; npm run test:e2e  # Windows PowerShell
```

What the tests cover:

- **Utilities:** search matching (including phone formats), sorting, pagination, page windows, CSV escaping and formula-injection protection, date ranges and buckets, formatting.
- **Data and calculations:** seed integrity (references, unique keys, order arithmetic, status history), revenue rules, KPIs and percent change, distributions, series, top products, categories, stock status.
- **Validation:** user, product, stock-adjustment and password schemas.
- **CRUD and services:** users and products CRUD, duplicate detection, delete protection, stock adjustment with notifications, categories, order filters and sorting, status workflow with restock and refund.
- **Components:** Button, Badge, ProductImage fallback, Pagination, ConfirmDialog accessibility, DataTable sorting with `aria-sort` and empty state.
- **Workflows (RTL):** login redirect and sign-in, creating a user with validation and duplicate email, role filter, order status update, not-found states.
- **E2E (Playwright):** dashboard renders without console errors, every sidebar link, `/` search navigation, theme persistence, product create → refresh → delete, CSV export content, and mobile drawer plus no horizontal overflow on every page.

## 9. Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_USE_MOCK_API` | `true` | `true` uses the in-browser mock API. `false` routes every service through Axios. |
| `VITE_API_BASE_URL` | `http://localhost:3000/api` | Base URL for the REST implementations. |
| `VITE_MOCK_LATENCY_MS` | `350` | Simulated network latency for the mock API (always 0 in tests). |

No secrets are needed. Don't commit `.env`; it's already git-ignored.

## 10. Project structure

```
src/
├── app/                 # App root, providers (QueryClient, theme sync), router (lazy routes)
├── components/
│   ├── ui/              # Button, Input, Select, Checkbox/Switch, Badge, Avatar, Tooltip, Dropdown,
│   │                    # Pagination, SearchInput, DateRangePicker, Card/SegmentedControl, ProductImage…
│   ├── layout/          # Sidebar, Header, GlobalSearch, PageHeader/Breadcrumbs, navigation config
│   ├── tables/          # Generic DataTable
│   ├── charts/          # RevenueChart, DonutChart, KpiCard, themed tooltip/axes
│   ├── forms/           # FormField (label/hint/error + aria wiring)
│   ├── feedback/        # Toaster, Skeleton, Spinner, Empty/Error states, ErrorBoundary
│   └── modals/          # Modal (focus trap), ConfirmDialog
├── features/
│   ├── analytics/       # metrics.ts (pure business logic), analyticsService, reports (CSV), charts, hooks
│   ├── dashboard/       # Dashboard widgets
│   ├── users/           # usersService, hooks, Zod schemas, form modal, actions
│   ├── orders/          # ordersService, orderWorkflow (state machine), table, status manager
│   ├── products/        # productsService, schemas, form/stock/category modals, actions
│   ├── settings/        # settingsService, schemas, settings sections
│   └── notifications/   # notificationsService, NotificationsMenu
├── hooks/               # useUrlState, useRangeFilter, useDebouncedValue
├── layouts/             # AppLayout (auth guard, sidebar + header shell)
├── pages/               # Route components (one per route)
├── services/
│   ├── api/             # env, Axios client + http helper, ApiError, query keys + invalidation
│   ├── mock/            # seed generator, catalog, in-memory DB + localStorage persistence
│   ├── authService.ts   # demo login
│   └── searchService.ts # global search
├── stores/              # Zustand: theme, ui (sidebar), auth session, toasts
├── styles/              # globals.css (design tokens, light/dark)
├── test/                # Vitest setup + workflow tests
├── types/               # Shared domain types and query contracts
└── utils/               # format, query (search/sort/paginate), csv, dateRange, random (PRNG), cn
e2e/                     # Playwright specs
public/products/         # Local category placeholder images (no external image dependencies)
```

## 11. Mock data architecture

- **`services/mock/seed.ts`** generates the dataset from a seeded PRNG (`mulberry32`), anchored to the first day the app runs:
  - **Users:** 2 Admins, 3 Managers and 75 Customers. Sign-ups speed up over time. Statuses are roughly 85 / 10 / 5 % Active / Inactive / Suspended.
  - **Products:** 36 realistic electronics products across 8 categories. A few are deliberately low or out of stock, and three are recent launches.
  - **Orders:** about 1,000 over 730 days, with volume growing over time plus a weekend lift and November–December seasonality. Each order has 1–4 items from products that already existed on the order date, bought by a customer who had already registered. Status depends on the order's age (recent orders are Pending or Processing, older ones Delivered, around 8 % Cancelled), and payment status matches the order status.
  - **Notifications** are generated from the latest orders, low-stock products, failed or refunded payments and new registrations.
- **Derived, not stored.** `user.totalOrders` / `totalSpent` and `product.categoryName` are computed at read time, so they can't drift out of sync after CRUD changes.
- **Service contract.** Each feature exposes an interface (for example `UsersService`) with a `mock*` and a `rest*` implementation. The mock
  wraps handlers in `respond()`, which adds latency, can simulate failures (Settings → Demo data → *Simulate API errors*) and
  returns deep copies, just like a network boundary would.
- **Caching.** TanStack Query handles fetching and caching. Because the data is interconnected (orders drive user totals, analytics and stock),
  `invalidateDomain()` invalidates every dependent cache after a mutation.

## 12. Data persistence

- The whole mock database is saved to `localStorage` under `cad-db-v1` after every mutation, so CRUD changes survive a refresh.
- UI preferences are stored separately: `cad-theme` (theme), `cad-ui` (sidebar collapsed) and `cad-session` (demo session).
- **Settings → Demo data → Reset data** regenerates everything. You can also clear the site's storage.
- Uploaded product images are stored as data URLs (max 400 KB each) in the same storage. Browsers usually allow about 5 MB per origin.

## 13. Known limitations

- **No backend.** Data lives in one browser profile. Different browsers or devices don't share it.
- **Demo authentication only.** The login checks that the email belongs to an active Admin or Manager. Passwords are never checked or stored, the session is a `localStorage` flag, and role checks in the UI are cosmetic. **None of this is security.**
- **Password change is a demo.** It validates the form in the browser and stores nothing.
- **Currency** changes formatting only. Amounts aren't converted.
- **Timezone** affects displayed dates. Chart bucketing uses the browser's local timezone.
- Orders are generated by the seed. The admin can manage them but can't create new ones (orders normally come from the storefront).
- Stock isn't reduced when historical seed orders are placed. It is restored when an order is cancelled and can be adjusted manually.
- Lists are filtered client-side in the mock. With a real backend, filtering and pagination should happen on the server (the query parameters are already shaped for that).

## 14. Future backend integration guide

1. **Implement the REST endpoints** that the `rest*` services already call, for example:
   - `GET /users?search&role&status&sortBy&sortDir&page&pageSize` → `Paginated<User>`
   - `GET/PATCH/DELETE /users/:id`, `POST /users`, `GET /users/email-available`
   - `GET /orders…`, `PATCH /orders/:id/status`, `PATCH /orders/:id/payment`
   - `GET/POST/PATCH/DELETE /products…`, `POST /products/:id/stock-adjustments`, `GET /products/brands`, `/categories`
   - `GET /analytics/dashboard?from&to&granularity`, `GET /analytics/report?…`
   - `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`
   - `GET /settings`, `PUT /settings/general`, `PUT /settings/notifications`, `GET /search?q`
   - `POST /auth/login`, `POST /auth/change-password`

   Response shapes are the TypeScript types in `src/types` and in each feature's `types/`. Errors should return `{ message, field? }`. The Axios interceptor maps them to `ApiError`, and forms show `field` errors inline.
2. Set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL=https://your-api`.
3. **Authentication:** replace `authService` with your identity provider (OIDC/OAuth, for example). Attach the access token in the request interceptor in
   `src/services/api/client.ts`, store tokens securely (prefer httpOnly cookies), and **enforce every permission on the server**.
4. Move the calculations in `metrics.ts` to the backend (or a reporting database) so large datasets don't have to be shipped to the browser. The same functions can serve as a reference implementation and test oracle.
5. Remove the demo-only pieces: the demo-data settings tab and the `resetDemoData` / simulate-errors controls.
