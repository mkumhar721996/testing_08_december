import { test, expect } from '@playwright/test'

test('home page shows the app shell', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect(page.getByText('Product', { exact: true })).toBeVisible()
})
