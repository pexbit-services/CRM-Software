import { expect } from '@playwright/test';
import { loadE2eCredentials } from './credentials.js';

/**
 * Sign in via the Login page (OTP disabled in .env.test).
 * Waits for setup-status so Sign in is enabled (default OTP flag is true until API responds).
 */
async function openLogin(page) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await page.goto('/login', { waitUntil: 'domcontentloaded' });
      return;
    } catch (err) {
      const interrupted = String(err?.message || '').includes('interrupted by another navigation');
      if (!interrupted || attempt === 2) throw err;
      await page.waitForURL(/\/login(?:$|\?)/, { timeout: 15000 });
      if (page.url().includes('/login')) return;
    }
  }
}

export async function loginAs(page, { email, password, companyName } = {}) {
  const creds = loadE2eCredentials();
  const userEmail = email || creds.companyA.adminEmail;
  const userPassword = password || creds.password;

  await openLogin(page);
  await page.evaluate(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('crm-remember-email');
    } catch {
      /* ignore */
    }
  });
  await page.goto('about:blank');
  await openLogin(page);
  await expect(page.getByRole('button', { name: /^Sign in$/i })).toBeEnabled({
    timeout: 20000,
  });

  await page.locator('#lq-e1').fill(userEmail);
  if (companyName) {
    await page.locator('#companyName').fill(companyName);
  }
  await page.locator('#lq-p1').fill(userPassword);
  await page.locator('.lq-in button.lq-btn[type="submit"]').click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 30000 });
  await expect
    .poll(async () => page.evaluate(() => Boolean(localStorage.getItem('token'))))
    .toBeTruthy();
}

export async function clearSession(page) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('crm-remember-email');
    } catch {
      /* ignore */
    }
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /^Sign in$/i })).toBeEnabled({
    timeout: 20000,
  });
}
