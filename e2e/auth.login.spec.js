import { test, expect } from '@playwright/test';
import { loginAs, clearSession } from './helpers/auth.js';
import { loadE2eCredentials } from './helpers/credentials.js';

test.describe('Auth — sign in', () => {
  test('super admin reaches dashboard with password-only login', async ({ page }) => {
    const creds = loadE2eCredentials();
    await loginAs(page, {
      email: creds.companyA.adminEmail,
      password: creds.password,
    });
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  });

  test('wrong password stays on login with an error', async ({ page }) => {
    const creds = loadE2eCredentials();
    await clearSession(page);
    await page.locator('#lq-e1').fill(creds.companyA.adminEmail);
    await page.locator('#lq-p1').fill('WrongPass999!');
    await page.locator('.lq-in button.lq-btn[type="submit"]').click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('.lq-err[role="alert"]')).toBeVisible({
      timeout: 10000,
    });
  });
});
