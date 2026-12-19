import { test, expect } from '@playwright/test';

test.describe('Responsive + theme', () => {
  test('login page fits mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/login');
    await expect(page.locator('#lq-e1')).toBeVisible();
    const box = await page.locator('body').boundingBox();
    expect(box?.width).toBeLessThanOrEqual(390);
  });

  test('sign in does not show the theme toggle', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('#lq-e1')).toBeVisible();
    await expect(page.getByRole('button', { name: /Toggle theme/i })).toHaveCount(0);
  });
});
