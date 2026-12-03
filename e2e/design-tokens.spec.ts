import { test, expect } from '@playwright/test'

import { seedSession } from './helpers/session'

/**
 * 验证 jimu-dashboard 令牌已生效并覆盖 Element Plus 默认值。
 * 规范见 DESIGN.md，令牌来源见 src/styles/design-system/tokens.css。
 */
test('applies the jimu-dashboard tokens over Element Plus', async ({ page }) => {
  await seedSession(page)
  await page.goto('/admin')

  const tokens = await page.evaluate(() => {
    const styles = getComputedStyle(document.documentElement)
    const read = (name: string) => styles.getPropertyValue(name).trim()

    return {
      // Element Plus 自带、本项目不覆盖的变量：用于证明其样式表已加载
      elColorWhite: read('--el-color-white'),
      elFontSizeBase: read('--el-font-size-base'),
      // 品牌令牌（tokens.css）
      accent: read('--ds-accent'),
      textUi: read('--ds-text-ui'),
      radius: read('--ds-radius'),
      weightMedium: read('--ds-w-medium'),
      // 由令牌映射到 Element Plus 的变量
      primary: read('--el-color-primary'),
      primaryLight3: read('--el-color-primary-light-3'),
      textPrimary: read('--el-text-color-primary'),
      fillColorLight: read('--el-fill-color-light'),
      borderRadius: read('--el-border-radius-base'),
    }
  })

  // Element Plus 样式已加载（否则下面的覆盖断言只是在验证自己的默认值）
  expect(tokens.elColorWhite).toBe('#fff')
  expect(tokens.elFontSizeBase).toBe('14px')

  expect(tokens.accent).toBe('#1f5aa0')
  expect(tokens.textUi).toBe('0.875rem')
  expect(tokens.radius).toBe('8px')
  expect(tokens.weightMedium).toBe('500')

  // 企业蓝覆盖了 Element Plus 默认的 #409eff
  expect(tokens.primary).toBe('#1f5aa0')
  // 由主色派生的色阶必须一并重算，否则 hover / 浅底仍是默认蓝
  expect(tokens.primaryLight3).toBe('#628cbd')
  expect(tokens.textPrimary).toBe('#0b0d10')
  expect(tokens.fillColorLight).toBe('#f6f7f9')
  expect(tokens.borderRadius).toBe('8px')
})

test('renders the shell with jimu-dashboard tokens', async ({ page }) => {
  await seedSession(page)
  await page.goto('/admin')

  await expect(page.locator('.brand')).toHaveCSS('color', 'rgb(11, 13, 16)')
  // 品牌名是拉丁字标，走 17px 与 600；正文与中文标题封顶 500
  await expect(page.locator('.brand')).toHaveCSS('font-size', '17px')
  await expect(page.locator('.brand')).toHaveCSS('font-weight', '600')
  await expect(page.locator('.sidebar-menu')).toHaveCSS('font-size', '14px')
})
