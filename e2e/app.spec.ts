import { expect, test, type Page } from '@playwright/test';

async function login(page: Page) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Any password (demo)').fill('demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

test.describe('Commerce Admin Dashboard', () => {
  test('signs in and shows dashboard KPIs and charts', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await login(page);
    await expect(page.getByRole('heading', { name: 'Dashboard', level: 1 })).toBeVisible();
    for (const label of ['Total Revenue', 'Total Orders', 'Total Customers', 'Average Order Value']) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole('img', { name: 'Revenue over time chart' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Orders' })).toBeVisible();
    expect(errors.filter((e) => !e.includes('fonts.g'))).toEqual([]);
  });

  test('navigates every sidebar link', async ({ page }) => {
    await login(page);
    for (const name of ['Users', 'Orders', 'Products', 'Analytics', 'Settings', 'Dashboard']) {
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name }).click();
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
    }
  });

  test('global search with "/" shortcut navigates to an entity', async ({ page }) => {
    await login(page);
    await page.locator('body').press('/');
    await expect(page.getByRole('combobox', { name: /Search users/ })).toBeFocused();
    await page.keyboard.type('ORD-1000');
    await expect(page.getByRole('option').first()).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/orders\/ORD-/);
  });

  test('theme toggle persists across reloads', async ({ page }) => {
    await login(page);
    const html = page.locator('html');
    const wasDark = await html.evaluate((el) => el.classList.contains('dark'));
    await page.getByRole('button', { name: /Switch to (dark|light) theme/ }).click();
    await expect(html).toHaveClass(wasDark ? /^(?!.*dark)/ : /dark/);
    await page.reload();
    expect(await html.evaluate((el) => el.classList.contains('dark'))).toBe(!wasDark);
  });

  test('product CRUD and data persistence after refresh', async ({ page }) => {
    await login(page);
    await page.goto('/products');
    await page.getByRole('button', { name: 'Add product' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create product' });
    await dialog.getByLabel('Product name').fill('E2E Test Speaker');
    await dialog.getByLabel('Description').fill('Portable speaker created by Playwright.');
    await dialog.getByLabel('SKU').fill('E2E-SPK-001');
    await dialog.getByLabel('Brand').fill('Testco');
    await dialog.getByLabel('Category').selectOption({ label: 'Smart Home' });
    await dialog.getByLabel(/^Price/).fill('79.99');
    await dialog.getByLabel('Original price').fill('99.99');
    await dialog.getByLabel('Stock quantity').fill('3');
    await dialog.getByLabel('Low stock threshold').fill('5');
    await dialog.getByRole('button', { name: 'Create product' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('searchbox', { name: /Search by name or SKU/ }).fill('E2E-SPK');
    await expect(page.getByRole('link', { name: 'E2E Test Speaker' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('link', { name: 'E2E Test Speaker' })).toBeVisible();

    // Delete it
    await page.getByRole('button', { name: 'Actions for E2E Test Speaker' }).click();
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await page.getByRole('dialog', { name: 'Delete product' }).getByRole('button', { name: 'Delete product' }).click();
    await expect(page.getByText('Product deleted')).toBeVisible();
    await expect(page.getByRole('link', { name: 'E2E Test Speaker' })).toHaveCount(0);
  });

  test('exports analytics CSV', async ({ page }) => {
    await login(page);
    await page.goto('/analytics');
    await expect(page.getByRole('heading', { name: 'Revenue', level: 2, exact: true })).toBeVisible();
    // Capture the generated file in the page (avoids browser-specific download handling).
    await page.evaluate(() => {
      const w = window as unknown as { __csv?: { name: string; text: Promise<string> } };
      const original = URL.createObjectURL.bind(URL);
      const blobs = new Map<string, Blob>();
      URL.createObjectURL = (obj: Blob | MediaSource) => {
        const url = original(obj);
        if (obj instanceof Blob) blobs.set(url, obj);
        return url;
      };
      HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
        const blob = blobs.get(this.href);
        if (blob) w.__csv = { name: this.download, text: blob.text() };
      };
    });
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Revenue by period' }).click();
    const csv = await page.evaluate(async () => {
      const w = window as unknown as { __csv?: { name: string; text: Promise<string> } };
      return w.__csv ? { name: w.__csv.name, text: await w.__csv.text } : null;
    });
    expect(csv?.name).toMatch(/^commerce-revenue-report_\d{4}-\d{2}-\d{2}_to_\d{4}-\d{2}-\d{2}\.csv$/);
    expect(csv?.text.replace(/^\uFEFF/, '').split('\r\n')[0]).toBe(
      'Period start,Period,Revenue,Orders,Unique customers,Previous period revenue,Previous period orders',
    );
    await expect(page.getByText('Report exported')).toBeVisible();
  });
});
