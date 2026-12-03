import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

const CONFIG = { public_registration: true, provisioning_enabled: true }

async function mockConfig(page: Page) {
  await page.route('**/api/v1/auth/config', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, message: 'ok', data: CONFIG }),
    }),
  )
}

test('desktop uses a 360px brand rail and a 24px auth title', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/login')

  await expect(page.locator('.auth-masthead')).toHaveCount(0)
  const rail = page.locator('.auth-context')
  const railBox = await rail.boundingBox()
  expect(railBox?.width).toBeCloseTo(360, 0)
  expect(railBox?.x).toBe(0)
  await expect(rail).toHaveCSS('background-color', 'rgb(11, 13, 16)')
  await expect(page.locator('.auth-panel')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(page.locator('.auth-context .brand-name')).toHaveText('Jimu Hub')
  await expect(page.getByText('统一身份')).toBeVisible()
  await expect(page.locator('.auth-panel-title')).toHaveCSS('font-size', '24px')
  await expect(page.getByText('使用管理员分配的账号登录，按角色进入工作区。')).toBeVisible()
})

test('mobile collapses the rail to a 72px brand bar without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')

  const railBox = await page.locator('.auth-context').boundingBox()
  expect(railBox?.height).toBeCloseTo(72, 0)
  await expect(page.locator('.auth-facts')).toBeHidden()
  await expect(page.locator('.auth-context .brand-name')).toBeVisible()
  await expect(page.locator('.auth-panel-title')).toHaveCSS('font-size', '24px')
  await expect(page.getByRole('button', { name: '登录' })).toHaveCSS('height', '44px')

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('no horizontal scroll at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await mockConfig(page)
  await page.goto('/register')

  await expect(page.getByText('填写账号信息，注册后返回登录页。')).toBeVisible()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.locator('.auth-context .brand-name')).toBeVisible()
})

test('rail copy wraps inside a 320px rail', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 })
  await page.goto('/login')

  const overflow = await page
    .locator('.auth-context')
    .evaluate((el) => el.scrollWidth - el.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test('a tall registration form stays reachable on a short viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 480 })
  await mockConfig(page)
  await page.goto('/register')

  const submit = page.getByRole('button', { name: '完成注册' })
  await submit.scrollIntoViewIfNeeded()
  await expect(submit).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight),
  ).toBe(true)
})

test('alerts do not create horizontal scroll after a failed login', async ({ page }) => {
  await page.route('**/api/v1/auth/login', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 1006, message: '认证信息无效，请检查用户名和密码后重试' }),
    }),
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/login')
  await page.getByLabel('用户名').fill('alice')
  await page.getByLabel('密码').fill('wrong')
  await page.getByRole('button', { name: '登录' }).click()

  await expect(page.getByText('认证信息无效，请检查用户名和密码后重试')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
