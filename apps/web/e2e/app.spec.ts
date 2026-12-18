import { test, expect } from '@playwright/test'

test('home page shows the Register new hire heading', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Register new hire' })).toBeVisible()
})
