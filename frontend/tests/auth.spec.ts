import { test, expect } from '@playwright/test'

test('should show login page and allow login', async ({ page }) => {
  await page.route('**/api/v1/auth/login', async route => {
    const json = { access_token: 'fake-token', token_type: 'bearer', user: { email: 'admin@test.com' } };
    await route.fulfill({ json });
  });

  await page.goto('/login')
  await expect(page.locator('h2')).toContainText('Sign In')
  
  // Fill the form
  await page.fill('input[type="email"]', 'admin@test.com')
  await page.fill('input[type="password"]', 'testpassword123')
  
  // Submit
  await page.click('button[type="submit"]')
  
  // Wait for redirect to dashboard
  await expect(page).toHaveURL('/dashboard')
  await expect(page.locator('h1').first()).toContainText('Welcome back')
})
