# Auth Pages Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the login and registration pages as a professional admin auth shell: a 360px dark brand rail beside a quiet, full-height white form panel.

**Architecture:** One shared `AuthLayout.vue` rewrite carries the whole visual change (shell grid, rail content, panel typography, responsive collapse). The two views only get updated descriptions; their forms, state machines and error handling stay untouched. A new Playwright spec pins the geometry so the layout cannot silently drift.

**Tech Stack:** Vue 3, Element Plus, Playwright, jimu-dashboard CSS tokens.

**Spec:** `docs/superpowers/specs/2026-12-03-auth-pages-redesign.md`

## Global Constraints

- Tokens only: every color, spacing, radius and type value comes from `--ds-*` / `--el-*`. The single exception is the auth title: `font-size: 1.5rem` (24px, fixed) with a comment saying auth titles do not scale with the viewport.
- Keep behavior and test hooks: `data-test` attributes, labels, button names, the TOTP/captcha error-code state machine, the registration switch, the closed state, the validation summary focus and the redirect handling must not change.
- Keep `.auth-shell`, `.auth-context`, `.auth-panel`, `.auth-content`, `.auth-panel-title`, `.auth-panel-description`, `.brand-mark`, `.brand-name` as stable class names; existing e2e tests depend on them.
- No new product capability: no SSO, forgot-password link/flow, email/name/invite fields, confirm password or strength meter.
- Do not edit `src/styles/design-system/` or the Element Plus mapping.
- Do not commit unless the user asks; this plan has no commit steps.
- Verification: `bun run check`, `bunx playwright test e2e/auth-layout.spec.ts e2e/login.spec.ts e2e/register.spec.ts`, `node ../jimu-design/dist/bin/jimu-ds.js audit src`.

## Review Focus

1. Short desktop viewport (1280×480): the tall registration form must scroll, and the submit button must be reachable — not clipped by `overflow: hidden` or a fixed panel height. Pinned by the short-viewport test in Task 1.
2. 320px phone: no horizontal page scroll; the mobile brand bar must not force the panel wider than the viewport. Pinned by the 320px test in Task 1.
3. Chinese capability copy inside a 320px rail (1000 viewport): the text wraps; the rail never scrolls horizontally. Pinned by the rail-overflow test in Task 1.
4. Long backend error messages: alerts stay inside the panel and do not create horizontal scroll after a failed login. Pinned by the alert test in Task 1.
5. Auth title size: 24px at both 1280 and 390; it must not inherit the fluid `--ds-text-h2` scale. Pinned by the title assertion in Task 1.

---

### Task 1: Pin the new auth geometry with failing e2e tests

**Files:**

- Create: `e2e/auth-layout.spec.ts`

**Interfaces:**

- Consumes: existing route mocks pattern from `e2e/helpers/session.ts`; app routes `/login`, `/register`.
- Produces: the geometry contract every later task must satisfy.

- [ ] **Step 1: Write the failing spec**

```ts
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
```

- [ ] **Step 2: Run the new spec and confirm it fails for the right reasons**

Run: `bunx playwright test e2e/auth-layout.spec.ts`
Expected: failures on the masthead count, the 360px rail width, the 24px title and the 72px mobile bar. The rail/panel colors and the overflow assertions may already pass; that is fine. Copy assertions come in Task 3.

---

### Task 2: Rewrite `AuthLayout.vue`

**Files:**

- Modify: `src/layouts/AuthLayout.vue` (template and `<style scoped>`; props and slot unchanged)

**Interfaces:**

- Consumes: `jimuMark` from `../assets/jimu-mark.svg`; props `{ panelTitle: string; panelDescription: string }`; the default slot.
- Produces: `.auth-shell` grid, `.auth-context` rail with `.brand-lockup` / `.brand-name` / `.auth-facts`, `.auth-panel` with `.auth-content` / `.auth-panel-title` / `.auth-panel-description`.

- [ ] **Step 1: Replace the template**

```vue
<template>
  <div class="auth-shell">
    <aside class="auth-context" aria-label="Jimu Hub 产品说明">
      <div class="brand-lockup">
        <img :src="jimuMark" class="brand-mark" alt="" aria-hidden="true" />
        <span class="brand-name">Jimu Hub</span>
      </div>

      <ul class="auth-facts">
        <li>
          <strong>统一身份</strong>
          <span>同一个账号进入管理与业务工作区。</span>
        </li>
        <li>
          <strong>角色授权</strong>
          <span>权限按角色授予，界面按能力呈现。</span>
        </li>
        <li>
          <strong>租户边界</strong>
          <span>归属与判定以服务端返回为准。</span>
        </li>
      </ul>
    </aside>

    <main class="auth-panel" aria-labelledby="auth-panel-title">
      <div class="auth-content">
        <h1 id="auth-panel-title" class="auth-panel-title">{{ panelTitle }}</h1>
        <p class="auth-panel-description">{{ panelDescription }}</p>

        <slot />
      </div>
    </main>
  </div>
</template>
```

Delete `.auth-masthead` and the `.auth-workspace` wrapper.

- [ ] **Step 2: Rewrite the shell styles**

Use these selector decisions; keep the existing form deep-styles unless a row below overrides them.

| Selector                                               | Decisions                                                                                                                                                                    |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.auth-shell`                                          | `display: grid`, `grid-template-columns: 360px minmax(0, 1fr)`, `min-height: 100vh`, `background: var(--ds-bg)`, `color: var(--ds-fg)`                                       |
| `.auth-context`                                        | flex column, `gap: 56px`, `padding: 40px`, `background: var(--ds-fg)`, `color: var(--ds-bg)`, `border-right: 1px solid color-mix(in srgb, var(--ds-bg) 12%, transparent)`    |
| `.brand-lockup`                                        | inline-flex, `align-items: center`, `gap: 10px`                                                                                                                              |
| `.brand-mark`                                          | `width: 28px`, `height: 28px`                                                                                                                                                |
| `.brand-name`                                          | `font-size: var(--ds-text-ui)`, `font-weight: var(--ds-w-strong)`, `letter-spacing: -0.01em`                                                                                 |
| `.auth-facts`                                          | grid, `gap: 24px`, `margin: 0`, `padding: 0`, `list-style: none`                                                                                                             |
| `.auth-facts li`                                       | grid, `gap: 6px`                                                                                                                                                             |
| `.auth-facts strong`                                   | `font-size: var(--ds-text-ui)`, `font-weight: var(--ds-w-medium)`                                                                                                            |
| `.auth-facts span`                                     | `color: var(--ds-surface)`, `font-size: var(--ds-text-xs)`, `line-height: var(--ds-lh-body)`                                                                                 |
| `.auth-panel`                                          | flex, center both axes, `padding: 48px`, `background: var(--ds-bg)`                                                                                                          |
| `.auth-content`                                        | `width: min(100%, 380px)`                                                                                                                                                    |
| `.auth-panel-title`                                    | `margin: 0`, `color: var(--ds-fg)`, `font-size: 1.5rem` (comment: fixed 24px), `font-weight: var(--ds-w-medium)`, `line-height: var(--ds-lh-title)`                          |
| `.auth-panel-description`                              | `margin: var(--ds-space-2) 0 0`, `color: var(--ds-muted)`, `font-size: var(--ds-text-ui)`, `line-height: var(--ds-lh-ui)`                                                    |
| `.auth-content :deep(.auth-form)`                      | `margin-top: var(--ds-space-6)`                                                                                                                                              |
| `.auth-content :deep(.auth-form .el-form-item)`        | `margin-bottom: 20px`                                                                                                                                                        |
| `.auth-content :deep(.auth-form .el-form-item__label)` | `height: auto`, `margin-bottom: var(--ds-space-2)`, `color: var(--ds-fg)`, `font-size: var(--ds-text-ui)`, `font-weight: var(--ds-w-medium)`, `line-height: var(--ds-lh-ui)` |
| `.auth-content :deep(.auth-alert-stack)`               | grid, `gap: var(--ds-space-3)`, `margin-top: var(--ds-space-5)`                                                                                                              |
| `.auth-content :deep(.auth-submit)`                    | `width: 100%`, `min-height: 40px`                                                                                                                                            |
| `.auth-content :deep(.auth-link)`                      | `color: var(--ds-accent)`, `font-size: var(--ds-text-ui)`                                                                                                                    |

Keep the existing input wrapper border/focus rules, captcha row/image rules, `.auth-options`, hover rule and reduced-motion rule. Delete rules for removed elements: `.auth-masthead`, `.auth-workspace`, `.auth-context-copy`, `.auth-context-rule`, `.auth-context-title`.

- [ ] **Step 3: Add the responsive rules**

| Breakpoint          | Decisions                                                                                                                                                                                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `max-width: 1023px` | `grid-template-columns: 320px minmax(0, 1fr)`; rail padding 32px; panel padding 32px                                                                                                                                                                                                                                               |
| `max-width: 899px`  | single column; rail is a horizontal bar: `min-height: 72px`, `padding: 0 24px`, `flex-direction: row`, `align-items: center`, `gap: 0`, no right border, `border-bottom: 1px solid color-mix(in srgb, var(--ds-bg) 12%, transparent)`; `.auth-facts { display: none }`; panel `padding: 32px 24px 48px`, `align-items: flex-start` |
| `max-width: 640px`  | keep the existing 44px minimum for `.auth-submit` and `.auth-options .el-checkbox`; captcha image 120×40 unchanged                                                                                                                                                                                                                 |

- [ ] **Step 4: Run the new spec until it passes**

Run: `bunx playwright test e2e/auth-layout.spec.ts`
Expected: 6 passed.

- [ ] **Step 5: Run the existing auth specs**

Run: `bunx playwright test e2e/login.spec.ts e2e/register.spec.ts e2e/design-tokens.spec.ts`
Expected: all pass. Fix only regressions caused by the shell; do not change assertions unless the spec's copy decision requires it.

---

### Task 3: Update the two page descriptions

**Files:**

- Modify: `src/features/auth/views/LoginView.vue`
- Modify: `src/features/auth/views/RegisterView.vue`

**Interfaces:**

- Consumes: `AuthLayout` props from Task 2.
- Produces: final copy asserted by the Task 3 assertions.

- [ ] **Step 1: Add the failing copy assertions**

In `e2e/auth-layout.spec.ts`, add the login copy to the first test:

```ts
await expect(page.getByText('使用管理员分配的账号登录，按角色进入工作区。')).toBeVisible()
```

And the register copy to the 320px test, after `page.goto('/register')`:

```ts
await expect(page.getByText('填写账号信息，注册后返回登录页。')).toBeVisible()
```

Run: `bunx playwright test e2e/auth-layout.spec.ts`
Expected: those two assertions fail.

- [ ] **Step 2: Update the login description**

In `LoginView.vue`, change the `AuthLayout` prop:

```vue
<AuthLayout
  panel-title="欢迎回来"
  panel-description="使用管理员分配的账号登录，按角色进入工作区。"
>
```

- [ ] **Step 3: Update the register description**

In `RegisterView.vue`, change the `AuthLayout` prop:

```vue
<AuthLayout panel-title="创建账号" panel-description="填写账号信息，注册后返回登录页。">
```

- [ ] **Step 4: Run the spec again**

Run: `bunx playwright test e2e/auth-layout.spec.ts e2e/login.spec.ts e2e/register.spec.ts`
Expected: all pass.

---

### Task 4: Visual pass and full verification

**Files:** none unless the visual pass finds a spacing defect in `AuthLayout.vue`.

- [ ] **Step 1: Capture the four widths**

Start `bun run dev --host 127.0.0.1`, then create `auth-shots.mjs` at the repo root and run it with `node auth-shots.mjs`. It writes `/tmp/auth-login-<width>.png` and `/tmp/auth-register-<width>.png`:

```js
import { chromium } from '@playwright/test'
const config = { public_registration: true, provisioning_enabled: true }
const browser = await chromium.launch()
for (const [width, height] of [
  [1280, 900],
  [1000, 800],
  [820, 900],
  [390, 844],
]) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  await page.route('**/api/v1/auth/config', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, message: 'ok', data: config }),
    }),
  )
  for (const path of ['/login', '/register']) {
    await page.goto(`http://127.0.0.1:5173${path}`)
    await page.waitForTimeout(400)
    await page.screenshot({ path: `/tmp/auth-${path.slice(1)}-${width}.png` })
  }
  await context.close()
}
await browser.close()
```

Delete `auth-shots.mjs` before Step 3, so lint and formatting see a clean tree.

- [ ] **Step 2: Check the screenshots against the spec**

- Rail is 360px at 1280, 320px at 1000; at 820 and 390 it is a 72px bar with only brand.
- No clipped Chinese copy in the rail; no horizontal scroll.
- Form title 24px; fields 40px; submit 40px (44px on mobile).
- Register at 820×900 shows the whole form without clipping; at 390 it scrolls normally.

Fix only defects against these expectations; do not add new visual ideas.

- [ ] **Step 3: Run the full gates**

```bash
bun run check
bunx playwright test e2e/auth-layout.spec.ts e2e/login.spec.ts e2e/register.spec.ts e2e/design-tokens.spec.ts
node ../jimu-design/dist/bin/jimu-ds.js audit src
```

Expected: `check` passes, Playwright passes, audit reports 0 issues.

- [ ] **Step 4: Report**

Summarize the shell change, the new spec, the copy changes and the screenshot findings. Do not commit.
