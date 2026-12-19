import { expect, test } from '@playwright/test'

test.use({ trace: 'off', screenshot: 'off', video: 'off' })

test('strategy route directs visitors to staff sign-in', async ({ page, request }) => {
  await page.route('**/api/session/', route => route.fulfill({ json: { user: null, csrfToken: 'guest', whatsappNumber: '' } }))
  await page.goto('/admin/strategy')
  await expect(page.getByRole('heading', { name: 'BiteCraft strategy' })).toBeVisible()
  await page.getByRole('link', { name: 'Staff sign in' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in as an administrator' })).toBeVisible()
  const denied = await request.get('/api/admin/strategy/')
  expect(denied.status()).toBe(403)
})

test.describe('seeded strategy workspace', () => {
  test('staff can use all modules, recalculate, export and navigate on mobile', async ({ page }) => {
    const email = process.env.BITECRAFT_STRATEGY_TEST_EMAIL
    const password = process.env.BITECRAFT_STRATEGY_TEST_PASSWORD
    test.skip(!email || !password, 'Set local seeded staff credentials to run the integration check.')
    test.setTimeout(90_000)
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/admin/strategy')
    await page.getByRole('link', { name: 'Staff sign in' }).click()
    await page.getByLabel('Staff email').fill(email!)
    await page.locator('input[name=admin-password]').fill(password!)
    await page.getByRole('button', { name: 'Admin sign in' }).click()
    await expect(page).toHaveURL(/\/admin\/strategy$/)
    await expect(page.getByRole('heading', { name: 'Executive overview' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Revenue & profitability' })).toBeVisible({ timeout: 16_000 })
    const sidebar = page.getByRole('navigation').filter({ has: page.getByRole('button', { name: 'Market intelligence' }) })
    for (const [button, heading] of [
      ['Market intelligence', 'Competitor benchmarks'], ['Consumer & STP', 'Question explorer'], ['Product strategy', 'Active product portfolio'],
      ['Unit economics', 'Basket and promotion thresholds'], ['Distribution', 'SKU × channel profitability'],
      ['Marketing', '90-day campaign calendar'], ['12-month forecast', 'Scenario comparison'], ['Business simulator', 'Scenario inputs'],
    ]) {
      await sidebar.getByRole('button', { name: button, exact: true }).click()
      await expect(page.getByRole('heading', { name: heading })).toBeVisible()
    }
    const revenue = page.locator('.st-card').filter({ hasText: 'Simulated revenue' }).locator('strong')
    const original = await revenue.textContent()
    const price = page.getByRole('spinbutton', { name: /Selling price/ })
    await price.fill('110')
    await price.press('Enter')
    await expect(revenue).not.toHaveText(original ?? '', { timeout: 16_000 })
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(revenue).toHaveText(original ?? '', { timeout: 16_000 })
    await sidebar.getByRole('button', { name: 'Data & reports' }).click()
    await expect(page.getByRole('heading', { name: 'Research and assumption register' })).toBeVisible()
    const file = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Excel', exact: true }).click()
    expect((await file).suggestedFilename()).toBe('bitecraft-base-forecast.xlsx')
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await expect(page.locator('.st-shell')).toHaveClass(/st-dark/)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Open navigation' }).click()
    await sidebar.getByRole('button', { name: 'Overview', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Executive overview' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    await page.getByRole('button', { name: 'Enter presentation mode' }).click()
    await expect(page.locator('.st-shell')).toHaveClass(/st-presentation/)
    await page.keyboard.press('Escape')
    await expect(page.locator('.st-shell')).not.toHaveClass(/st-presentation/)
    expect(errors).toEqual([])
  })
})

