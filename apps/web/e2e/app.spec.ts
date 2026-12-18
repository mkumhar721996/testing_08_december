import { test, expect } from '@playwright/test'

test('home page shows the templates heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Onboarding templates', level: 1 })).toBeVisible()
})
