import { test, expect } from '@playwright/test'

test('home page shows the menu heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Menu' })).toBeVisible()
})
