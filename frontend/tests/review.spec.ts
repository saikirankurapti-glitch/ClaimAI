import { test, expect } from '@playwright/test'

test('should show human review queue', async ({ page }) => {
  await page.route('**/api/v1/auth/login', async route => {
    const json = { access_token: 'fake-token', token_type: 'bearer', user: { email: 'admin@test.com' } };
    await route.fulfill({ json });
  });

  await page.goto('/login')
  await page.fill('input[type="email"]', 'admin@test.com')
  await page.fill('input[type="password"]', 'testpassword123')
  await page.click('button[type="submit"]')
  await expect(page).toHaveURL('/dashboard')

  // Go to Review queue
  await page.goto('/review-queue')
  await expect(page.locator('h1')).toContainText('Human Review Queue')
})
