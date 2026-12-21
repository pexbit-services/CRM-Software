import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth.js';
import { loadE2eCredentials } from './helpers/credentials.js';

test.describe('Pex AI locked company', () => {
  test('shows the locked card and does not open chat', async ({ page }) => {
    const creds = loadE2eCredentials();
    await loginAs(page, {
      email: creds.companyA.adminEmail,
      password: creds.password,
      companyName: creds.companyA.name,
    });
    await expect(page.getByRole('button', { name: /Unlock Pex AI/i }).first()).toBeVisible();
    const aiCalls = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/ai/')) aiCalls.push(req.url());
    });
    await page
      .getByRole('button', { name: /Unlock Pex AI/i })
      .first()
      .click();
    await expect(page).toHaveURL(/settings/);
    const unlockCard = page.locator('#plan-pex-ai');
    await expect(unlockCard).toBeVisible();
    await expect
      .poll(async () => {
        const box = await unlockCard.boundingBox();
        const tabs = await page.locator('.settings-tabs').boundingBox();
        if (!box || !tabs) return false;
        return box.y >= tabs.y + tabs.height - 1 && box.y < 720;
      })
      .toBe(true);
    expect(aiCalls).toEqual([]);
    await expect(page.getByRole('button', { name: /Pex AI ·/i })).toHaveCount(0);
  });

  test('lets a manager open the upgrade card', async ({ page }) => {
    const creds = loadE2eCredentials();
    await loginAs(page, {
      email: creds.companyA.roles.manager,
      password: creds.password,
      companyName: creds.companyA.name,
    });
    await page
      .getByRole('button', { name: /Unlock Pex AI/i })
      .first()
      .click();
    await expect(page).toHaveURL(/settings/);
    await expect(page.locator('#plan-pex-ai')).toBeVisible();
  });

  for (const key of ['leader', 'sales', 'telecaller']) {
    test(`asks a locked ${key} to contact the Super Admin`, async ({ page }) => {
      const creds = loadE2eCredentials();
      await loginAs(page, {
        email: creds.companyA.roles[key],
        password: creds.password,
        companyName: creds.companyA.name,
      });
      const aiCalls = [];
      page.on('request', (req) => {
        if (req.url().includes('/api/ai/')) aiCalls.push(req.url());
      });
      await page
        .getByRole('button', { name: /Unlock Pex AI/i })
        .first()
        .click();
      await expect(
        page.getByText('Pex AI is not active for your company. Ask your Super Admin to unlock it.')
      ).toBeVisible();
      await expect(page).not.toHaveURL(/settings/);
      expect(aiCalls).toEqual([]);
    });
  }
});

test.describe('Pex AI entitled company', () => {
  test('shows the card first and streams an answer', async ({ page }) => {
    const creds = loadE2eCredentials();
    test.skip(!creds.companyB?.aiAdminEmail, 'AI company was not seeded');
    await loginAs(page, {
      email: creds.companyB.aiAdminEmail,
      password: creds.password,
      companyName: creds.companyB.name,
    });
    const card = page.locator('.pex-ai-widget');
    await expect(card.getByRole('button', { name: 'Open chat' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Move Pex AI' })).toBeVisible();
    await expect(page.getByText('Unlock Pex AI')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Pex AI locked' })).toHaveCount(0);
    await card.getByRole('button', { name: 'Open chat' }).click();
    await expect(page.getByRole('button', { name: /Pex AI\s+Medium/i })).toBeVisible();
    await page.getByRole('button', { name: /Pex AI\s+Medium/i }).click();
    await page.getByRole('menuitem', { name: /More models/i }).click();
    await expect(page.getByRole('menuitem', { name: /Pex AI Lite/i })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: /Pex AI Pro/i })).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/claude|anthropic|sonnet|opus|haiku/i);
    await page.keyboard.press('Escape');
    const chat = page.getByRole('complementary', { name: 'Pex AI' });
    await chat.getByPlaceholder('Ask Pex AI…').fill('How many follow-ups are left today?');
    await page.evaluate(() => {
      const g = globalThis;
      g.__pexWorkingSeen = false;
      const mark = () => {
        if (g.document.body?.innerText?.includes('Pex AI is working…')) g.__pexWorkingSeen = true;
      };
      mark();
      g.__pexWorkingObserver = new g.MutationObserver(mark);
      g.__pexWorkingObserver.observe(g.document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
    await chat.getByRole('button', { name: 'Send' }).click();
    await expect.poll(() => page.evaluate(() => globalThis.__pexWorkingSeen === true)).toBe(true);
    await expect(
      chat.getByText('Pex AI can make mistakes. Please re-check important information.')
    ).toBeVisible();
    await expect(chat.getByRole('button', { name: 'Show steps' })).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('Pex AI is working…')).toHaveCount(0);
  });

  test('keeps Pex AI unlocked for every role and limits Pro for sales roles', async ({ page }) => {
    const creds = loadE2eCredentials();
    const emails = [
      creds.companyB.roles.manager,
      creds.companyB.roles.leader,
      creds.companyB.roles.sales,
      creds.companyB.roles.telecaller,
    ];
    for (const email of emails) {
      await loginAs(page, {
        email,
        password: creds.password,
        companyName: creds.companyB.name,
      });
      const card = page.locator('.pex-ai-widget');
      await expect(card.getByRole('button', { name: 'Open chat' })).toBeVisible();
      await expect(page.getByText('Unlock Pex AI')).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Pex AI locked' })).toHaveCount(0);
    }

    await loginAs(page, {
      email: creds.companyB.roles.sales,
      password: creds.password,
      companyName: creds.companyB.name,
    });
    await page.locator('.pex-ai-widget').getByRole('button', { name: 'Open chat' }).click();
    await page.getByRole('button', { name: /Pex AI\s+Medium/i }).click();
    await page.getByRole('menuitem', { name: /More models/i }).click();
    await expect(page.getByRole('menuitem', { name: /Pex AI Pro/i })).toBeDisabled();
    await expect(page.getByText('Admins only').first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/claude|anthropic|sonnet|opus|haiku/i);
  });
});
