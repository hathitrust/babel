import { expect, test } from '@playwright/test';
import { scanWithAxe } from './helpers/axe.js';

test.describe('pt loads', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/cgi/pt?id=test.pd_open');
    await expect(page.locator('#main')).toBeVisible();
  });

  test('has title', async ({ page }) => {
    await expect(page).toHaveTitle(/HathiTrust Digital Library/);
  });

  test('sidebar is visible', async ({ page }) => {
    await expect(page.locator('aside')).toBeVisible();
  });

  test('has main element', async ({ page }) => {
    const main = page.getByRole('main');
    await expect(main).toHaveId('main');
  });

  test('axe scan of reader view', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'axe results are logged from chromium only');
    await page.getByRole('button', { name: 'Allow all cookies' }).click();
    await expect(page.getByLabel('Page scan 1')).toHaveAttribute('data-loaded', 'true');

    // TEMPORARY, DO NOT MERGE: injects a WCAG violation (button with no name) to show the check failing in CI
    await page.evaluate(() => {
      const box = document.createElement('div');
      box.innerHTML = '<button style="width:40px;height:40px"></button>';
      document.body.appendChild(box);
    });

    await scanWithAxe(page, 'reader view');
  });
});

test('request with skin=alicorn load page with firebird elements', async ({ page }) => {
  await page.goto('/cgi/pt?id=test.pd_open&skin=alicorn');
  await expect(page.locator('#main')).toBeVisible();

  await expect(page.locator('hathi-website-header')).toBeVisible();
});
