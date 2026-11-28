import { expect, test } from '@playwright/test';

const PAGES = ['/dashboard', '/users', '/orders', '/products', '/analytics', '/settings'];

test('mobile: drawer navigation and no horizontal overflow', async ({ page }) => {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder('Any password (demo)').fill('demo');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  for (const path of PAGES) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
  }

  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('link', { name: 'Orders' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Orders', level: 1 })).toBeVisible();
});
