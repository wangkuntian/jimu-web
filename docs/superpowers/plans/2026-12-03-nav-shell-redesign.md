# Navigation Shell Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the two duplicated console layouts with one `AppShell` that renders a grouped sidebar and a topbar carrying workspace context and the account menu.

**Architecture:** `src/app/navigation.ts` owns the surface metadata, grouped navigation, permission filtering and switch targets as pure functions. `src/layouts/AppShell.vue` renders the grid shell and consumes that module; `PortalLayout.vue` and `UserLayout.vue` become thin wrappers so the router and unit-test mount points stay unchanged.

**Tech Stack:** Vue 3, Element Plus, Lucide icons, jimu-dashboard tokens, Playwright, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-nav-shell-redesign.md`

## Global Constraints

- Tokens only: colors, spacing, radii, type and motion come from `--ds-*` / `--el-*`. Reuse the existing shell metrics (sidebar 232/64, topbar 56, content 1120, nav item 40).
- Preserve behavior: routes, guards, permission checks, logout, skip link, `aria-expanded`/`aria-controls` on the sidebar toggle, and the account trigger's `aria-label="打开账户菜单"`.
- Do not add a tenant fetch, org name, search, notifications, help, theme toggle, or submenus.
- Keep `PortalLayout` / `UserLayout` as mountable wrappers that forward the default slot.
- Update every test that asserts the old topbar (`没有账户/操作区`, `.topbar-brand`) or the old account menu items.
- Do not edit `src/styles/design-system/`.
- Do not commit unless the user asks; this plan has no commit steps.
- Verification: `bun run check`, `bun run test:e2e`, `node ../jimu-design/dist/bin/jimu-ds.js audit src`.

## Review Focus

1. A user with only one platform permission (e.g. users `GET`) sees exactly that item; an empty platform group disappears instead of rendering a bare label. Pinned by Task 1 unit tests and Task 3 e2e.
2. A zero-role workspace user has no admin switch: the topbar shows a static workspace label, no dropdown. Pinned by Task 1 unit tests and Task 3 e2e.
3. Collapsed rail (64px): group labels disappear, icons stay centered, the active item keeps its accent bar and tooltip. Pinned by Task 3 e2e.
4. Mobile 390px: visual order is topbar → horizontal nav → main; the nav scrolls horizontally to the last item; the page has no horizontal scroll. Pinned by Task 3 e2e.
5. Workspace switching from the topbar reaches the other surface and `jimu.last_surface` is remembered; switching back does not loop. Pinned by Task 3 e2e.
6. A short viewport still scrolls the page; the grid must not turn the main area into a clipped inner scroll container. Pinned by the short-viewport e2e test in Task 3.

---

### Task 1: Navigation module and its unit tests

**Files:**

- Create: `src/app/navigation.ts`
- Create: `tests/unit/navigation.spec.ts`

**Interfaces:**

- Consumes: `hasPermission` / `apiResource` from `../shared/api/config`, `canAccessAdminSurface` / `AppSurface` from `../shared/auth/surfaces`, Lucide icons.
- Produces:
  - `NavItem { index: string; label: string; icon: Component }`
  - `NavGroup { label: string; items: NavItem[] }`
  - `SurfaceMeta { id: AppSurface; label: string; home: string; security: string; icon: Component }`
  - `SURFACES: Record<AppSurface, SurfaceMeta>`
  - `buildNavigation(surface: AppSurface): NavGroup[]`
  - `flattenNavigation(groups: NavGroup[]): NavItem[]`
  - `findActiveGroup(groups: NavGroup[], path: string): NavGroup | null`
  - `switchableSurfaces(current: AppSurface): SurfaceMeta[]`

- [ ] **Step 1: Write the failing unit tests**

```ts
import { afterEach, describe, expect, it } from 'vitest'

import {
  buildNavigation,
  findActiveGroup,
  flattenNavigation,
  switchableSurfaces,
} from '../../src/app/navigation'
import { clearIdentity, saveIdentity } from '../../src/shared/auth/session'

function signIn(permissions: string[], roles: string[] = []) {
  saveIdentity({
    user: {
      id: 1,
      username: 'admin',
      status: 1,
      tenant_id: 1,
      created_at: '2026-10-19T00:00:00Z',
    },
    roles,
    permissions: permissions.map((resource) => ({ resource, action: 'GET' })),
  })
}

describe('navigation', () => {
  afterEach(() => {
    clearIdentity()
  })

  it('groups the admin navigation and drops an empty platform group', () => {
    signIn([])

    expect(buildNavigation('admin').map((group) => group.label)).toEqual(['工作台', '账号'])
  })

  it('keeps only the permitted platform items', () => {
    signIn(['/api/v1/users'])

    const platform = buildNavigation('admin').find((group) => group.label === '平台管理')
    expect(platform?.items.map((item) => item.label)).toEqual(['用户管理'])
  })

  it('returns the workspace groups', () => {
    signIn([])

    expect(
      buildNavigation('workspace').map((group) => ({
        label: group.label,
        items: group.items.map((item) => item.label),
      })),
    ).toEqual([
      { label: '工作台', items: ['工作空间'] },
      { label: '账号', items: ['账号安全'] },
    ])
  })

  it('finds the active group by exact and nested paths', () => {
    signIn(['/api/v1/users', '/api/v1/roles', '/api/v1/tenants'])
    const groups = buildNavigation('admin')
    const permitted = groups

    expect(findActiveGroup(permitted, '/admin')?.label).toBe('工作台')
    expect(findActiveGroup(permitted, '/admin/users')?.label).toBe('平台管理')
    expect(findActiveGroup(permitted, '/admin/users/42')?.label).toBe('平台管理')
    expect(findActiveGroup(permitted, '/admin/account/security')?.label).toBe('账号')
    expect(findActiveGroup(permitted, '/unknown')).toBeNull()
    expect(flattenNavigation(groups).length).toBeGreaterThan(0)
  })

  it('offers the other surface only when it is reachable', () => {
    signIn([])
    expect(switchableSurfaces('workspace')).toEqual([])
    expect(switchableSurfaces('admin').map((surface) => surface.id)).toEqual(['workspace'])

    signIn(['/api/v1/users'])
    expect(switchableSurfaces('workspace').map((surface) => surface.id)).toEqual(['admin'])
  })
})
```

- [ ] **Step 2: Run the tests to confirm the module is missing**

Run: `bunx vitest run tests/unit/navigation.spec.ts`
Expected: FAIL with an import error for `src/app/navigation`.

- [ ] **Step 3: Implement `src/app/navigation.ts`**

Group definitions to match:

| Surface   | Group    | Items (permission gate)                                                                                                                                            |
| --------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| admin     | 工作台   | `/admin` 工作概览 (House)                                                                                                                                          |
| admin     | 平台管理 | `/admin/users` 用户管理 (Users), `/admin/roles` 角色管理 (KeyRound), `/admin/tenants` 租户管理 (Building2) — each gated by `GET` on `/users`, `/roles`, `/tenants` |
| admin     | 账号     | `/admin/account/security` 账号安全 (ShieldCheck)                                                                                                                   |
| workspace | 工作台   | `/workspace` 工作空间 (LayoutGrid)                                                                                                                                 |
| workspace | 账号     | `/workspace/account/security` 账号安全 (ShieldCheck)                                                                                                               |

- `buildNavigation` filters empty groups.
- `findActiveGroup` picks the longest item index where `path === index || path.startsWith(index + '/')`.
- `switchableSurfaces` excludes the current surface; the admin target is allowed only when `canAccessAdminSurface()` is true, the workspace target is always allowed.
- `SURFACES` labels: `管理控制台` / `用户工作区`; homes and security paths as above; icons `Building2` for admin, `LayoutGrid` for workspace.

- [ ] **Step 4: Run the tests until they pass**

Run: `bunx vitest run tests/unit/navigation.spec.ts`
Expected: 5 passed.

---

### Task 2: One `AppShell` and thin wrappers

**Files:**

- Create: `src/layouts/AppShell.vue`
- Modify: `src/layouts/PortalLayout.vue` (replace with wrapper)
- Modify: `src/layouts/UserLayout.vue` (replace with wrapper)
- Modify: `tests/unit/layouts.spec.ts`

**Interfaces:**

- Consumes: everything Task 1 produces; `getIdentity`, `logout`, `LOGIN_ROUTE`, `canAccessAdminSurface`.
- Produces: shell classes used by e2e: `.app-shell`, `.app-topbar`, `.app-sidebar`, `.app-main`, `.sidebar-nav`, `.sidebar-menu`, `.brand`, `.brand-mark`, `.brand-text`, `.sidebar-toggle`, `.topbar-mark`, `.topbar-crumbs`, `.crumb-root`, `.crumb-group`, `.topbar-current`, `.topbar-actions`, `.workspace-switch`, `.workspace-static`, `.account-trigger`, `.account-avatar`, `.account-copy`, `.account-role`, `.account-menu-label`.

- [ ] **Step 1: Update `tests/unit/layouts.spec.ts` first**

For `PortalLayout` (admin identity with users/roles/tenants GET and `roles: ['超级管理员']`):

- Keep the `el-aside` / `el-header` / `el-main` assertions.
- Replace the `.el-container` assertion with `.app-shell`.
- Assert group titles `工作台`, `平台管理`, `账号` exist (`.el-menu-item-group__title`).
- Assert `.topbar-crumbs` exists, `.topbar-current` text is `工作概览`.
- Assert `.topbar-actions` and `.account-trigger` exist; `.workspace-switch` exists and contains `管理控制台`.
- Assert the role is now visible in the account block (`超级管理员`) and `.account-role` is not empty.
- Drop `.topbar-user` / `.topbar-actions` absence assertions; keep `.primary-nav` absent and `.sidebar-logout` absent.

For `UserLayout` (zero-role identity):

- Assert group titles `工作台`, `账号`.
- Assert `.workspace-static` contains `用户工作区` and `.workspace-switch` does not exist.
- Assert `.account-trigger` exists and no admin-only items appear.

- [ ] **Step 2: Run the unit tests to confirm they fail**

Run: `bunx vitest run tests/unit/layouts.spec.ts`
Expected: FAIL on the new structure assertions.

- [ ] **Step 3: Replace `PortalLayout.vue` and `UserLayout.vue` with wrappers**

```vue
<!-- PortalLayout.vue -->
<script setup lang="ts">
import AppShell from './AppShell.vue'
</script>

<template>
  <AppShell surface="admin">
    <slot />
  </AppShell>
</template>
```

`UserLayout.vue` is identical with `surface="workspace"`.

- [ ] **Step 4: Create `AppShell.vue`**

Script imports `ChevronDown`, `LogOut`, `PanelLeft`, `ShieldCheck` from `@lucide/vue`; `jimuMark`; `RouterLink`, `RouterView`, `useRoute`, `useRouter`; `LOGIN_ROUTE`; `logout`; `getIdentity`; and the Task 1 exports. Props `{ surface: AppSurface }`; state `sidebarCollapsed` (initial `matchMedia('(max-width: 1023px)')`), `isMobileViewport` (`max-width: 640px`); computed `menuMode`, `menuCollapsed`, `identity`, `username`, `role`, `initials`, `surfaceMeta`, `navGroups`, `flatItems`, `activeGroup`, `currentPageLabel`, `switchTargets`. Handlers: `toggleSidebar`, `onLogout`, `onAccountCommand` (`security` | `logout`), `onWorkspaceCommand` (`router.push(home)`). Keep the media-listener lifecycle from the old layouts.

Template skeleton:

```vue
<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>

  <div class="app-shell" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <el-header class="app-topbar">
      <el-button
        class="sidebar-toggle"
        text
        :aria-label="sidebarCollapsed ? '展开导航' : '收起导航'"
        :aria-expanded="!sidebarCollapsed"
        aria-controls="primary-sidebar"
        @click="toggleSidebar"
      >
        <el-icon><PanelLeft /></el-icon>
      </el-button>

      <RouterLink class="topbar-mark" :to="surfaceMeta.home" aria-label="Jimu Hub">
        <img :src="jimuMark" alt="" aria-hidden="true" />
      </RouterLink>

      <nav class="topbar-crumbs" aria-label="面包屑">
        <RouterLink class="crumb-root" :to="surfaceMeta.home">{{ surfaceMeta.label }}</RouterLink>
        <template v-if="activeGroup && !isMobileViewport">
          <span class="crumb-sep" aria-hidden="true">/</span>
          <span class="crumb-group">{{ activeGroup.label }}</span>
        </template>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="topbar-current" aria-current="page">{{ currentPageLabel }}</span>
      </nav>

      <div class="topbar-actions">
        <el-dropdown v-if="switchTargets.length" trigger="click" @command="onWorkspaceCommand">
          <el-button class="workspace-switch" text aria-label="切换工作区">
            <el-icon><component :is="surfaceMeta.icon" /></el-icon>
            <span class="workspace-switch-label">{{ surfaceMeta.label }}</span>
            <el-icon class="workspace-switch-arrow"><ChevronDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="target in switchTargets"
                :key="target.id"
                :command="target.home"
              >
                <span class="account-menu-label">
                  <component :is="target.icon" :size="16" aria-hidden="true" />
                  {{ target.label }}
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <span v-else class="workspace-static" :title="surfaceMeta.label">
          <el-icon><component :is="surfaceMeta.icon" /></el-icon>
          <span class="workspace-switch-label">{{ surfaceMeta.label }}</span>
        </span>

        <el-dropdown trigger="click" @command="onAccountCommand">
          <el-button class="account-trigger" text aria-label="打开账户菜单" :title="username">
            <el-avatar class="account-avatar" :size="32" aria-hidden="true">{{
              initials
            }}</el-avatar>
            <span class="account-copy">
              <strong>{{ username }}</strong>
              <small v-if="role" class="account-role">{{ role }}</small>
            </span>
            <el-icon class="account-arrow"><ChevronDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="security">
                <span class="account-menu-label"
                  ><ShieldCheck :size="16" aria-hidden="true" />账号安全</span
                >
              </el-dropdown-item>
              <el-dropdown-item command="logout" divided>
                <span class="account-menu-label"
                  ><LogOut :size="16" aria-hidden="true" />退出登录</span
                >
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>

    <el-aside id="primary-sidebar" class="app-sidebar">
      <RouterLink
        class="brand"
        :aria-label="`Jimu Hub ${surfaceMeta.label}`"
        :to="surfaceMeta.home"
      >
        <img :src="jimuMark" class="brand-mark" alt="" aria-hidden="true" />
        <span class="brand-text">Jimu Hub</span>
      </RouterLink>

      <el-scrollbar class="sidebar-scroll">
        <nav class="sidebar-nav" aria-label="主导航">
          <el-menu
            class="sidebar-menu"
            :default-active="route.path"
            :mode="menuMode"
            :collapse="menuCollapsed"
            :ellipsis="false"
            :router="true"
          >
            <template v-if="isMobileViewport">
              <el-menu-item
                v-for="item in flatItems"
                :key="item.index"
                :index="item.index"
                :aria-label="item.label"
              >
                <el-icon><component :is="item.icon" /></el-icon>
                <template #title>{{ item.label }}</template>
              </el-menu-item>
            </template>
            <template v-else>
              <el-menu-item-group
                v-for="group in navGroups"
                :key="group.label"
                :title="group.label"
              >
                <el-menu-item
                  v-for="item in group.items"
                  :key="item.index"
                  :index="item.index"
                  :aria-label="item.label"
                >
                  <el-icon><component :is="item.icon" /></el-icon>
                  <template #title>{{ item.label }}</template>
                </el-menu-item>
              </el-menu-item-group>
            </template>
          </el-menu>
        </nav>
      </el-scrollbar>
    </el-aside>

    <el-main id="main-content" class="app-main" tabindex="-1">
      <slot>
        <RouterView />
      </slot>
    </el-main>
  </div>
</template>
```

- [ ] **Step 5: Write the shell styles**

Reuse the old sidebar/menu/topbar/main rules from `PortalLayout.vue` as the base, then apply:

| Selector                                          | Decisions                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `.app-shell`                                      | `display: grid`, `--sidebar-width: var(--ds-side-w)`, `grid-template-columns: var(--sidebar-width) minmax(0, 1fr)`, `grid-template-rows: var(--ds-topbar-h) minmax(0, 1fr)`, `grid-template-areas: "side top" "side main"`, `min-height: 100vh`, `background: var(--ds-surface)`, `color: var(--ds-fg)`                                                                                                                                                                                                                                             |
| `.app-shell.is-sidebar-collapsed`                 | `--sidebar-width: var(--ds-side-w-rail)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `.app-topbar`                                     | `grid-area: top`, sticky top 0, `z-index: var(--ds-z-sticky)`, flex, `gap: var(--ds-space-2)`, `padding: 0 var(--ds-space-6)`, `--el-header-height: var(--ds-topbar-h)`, `background: var(--ds-bg)`, `border-bottom: 1px solid var(--ds-line)`                                                                                                                                                                                                                                                                                                      |
| `.app-sidebar`                                    | `grid-area: side`, sticky top 0, `height: 100dvh`, `--el-aside-width: var(--sidebar-width)`, flex column, `background: var(--ds-bg)`, `border-right: 1px solid var(--ds-line)`, `overflow: hidden`                                                                                                                                                                                                                                                                                                                                                  |
| `.sidebar-nav`                                    | `padding: var(--ds-space-2) var(--ds-space-2) var(--ds-space-4)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `.sidebar-menu`                                   | keep old variables; add `--el-menu-base-level-padding: 10px`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `.sidebar-menu :deep(.el-menu-item-group__title)` | `padding: var(--ds-space-3) 10px var(--ds-space-1)`, `color: var(--ds-muted)`, `font-size: var(--ds-text-micro)`, `font-weight: var(--ds-w-medium)`, `line-height: 1.4`, no tracking                                                                                                                                                                                                                                                                                                                                                                |
| First group title                                 | `padding-top: var(--ds-space-1)`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Collapsed                                         | `.is-sidebar-collapsed .sidebar-menu :deep(.el-menu-item-group__title) { display: none }`; keep the old centered-icon rules                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `.app-main`                                       | `grid-area: main`, `min-width: 0`, `overflow: visible`, `container-name: app-main`, `container-type: inline-size` (PortalView relies on it), old width/padding rules (`min(calc(100% - 64px), var(--ds-content-max))`, padding 40/0/48), media 1023 and 640; drop `flex: 1`                                                                                                                                                                                                                                                                         |
| `.topbar-mark`                                    | hidden by default; `width: 24px; height: 24px`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `.topbar-crumbs`                                  | flex, `gap: var(--ds-space-2)`, `font-size: var(--ds-text-xs)`, `min-width: 0`; root/group/sep muted; `.topbar-current` fg/500/truncate                                                                                                                                                                                                                                                                                                                                                                                                             |
| `.topbar-actions`                                 | `margin-left: auto`, flex, align center, gap 8                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `.workspace-switch`, `.workspace-static`          | 12px, gap 6, muted fg; label hidden <640                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `.account-trigger`                                | height 44, gap 8, padding 4 8                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `.account-avatar`                                 | 32px, `border-radius: var(--ds-radius-sm)` (6px), fg bg, bg text, 12/600                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `.account-copy`                                   | grid, `text-align: left`; username 14/500; role 12 muted, ellipsis; hidden <640                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `.account-role`                                   | hidden <900                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Mobile `<640`                                     | `grid-template-columns: minmax(0, 1fr)`, `grid-template-rows: auto auto minmax(0, 1fr)`, `grid-template-areas: "top" "side" "main"`; `.app-topbar { padding: 0 var(--ds-space-4) }`; `.topbar-mark { display: block }`; `.sidebar-toggle` and `.crumb-root` hidden; `.app-sidebar { position: static; height: auto; --el-aside-width: 100%; border-right: 0; border-bottom: 1px solid var(--ds-line) }`; hide `.brand`; `.sidebar-nav { padding: 0 }`; horizontal menu rules from the old layout (44px items, max-content width, horizontal scroll) |

Keep the old `@media (max-width: 1023px)` rules for topbar padding 24 and main width `calc(100% - 48px)`, and the 640 main width `calc(100% - 32px)` / padding 24.

- [ ] **Step 6: Run the unit tests and typecheck**

Run: `bunx vitest run tests/unit/layouts.spec.ts && bun run typecheck`
Expected: pass.

---

### Task 3: Update the navigation e2e

**Files:**

- Modify: `e2e/vue.spec.ts`
- Modify: `e2e/workspaces.spec.ts`

**Interfaces:**

- Consumes: the Task 2 classes and the Task 1 switch targets.
- Produces: e2e coverage for groups, topbar account/workspace, collapsed labels, mobile order and permission filtering.

- [ ] **Step 1: Update the first admin test**

- Remove `.topbar-user` / `.topbar-actions` absence assertions.
- Assert `.topbar-actions`, `.workspace-switch` (contains `管理控制台`) and `.account-trigger` are visible.
- Assert the group titles `工作台`, `平台管理`, `账号` are visible.
- Keep `.primary-nav` absent and the account trigger visible.

- [ ] **Step 2: Update the 822px test**

- Replace the `.topbar-brand` assertions with `.topbar-crumbs` visible and `.topbar-current` text `工作概览`.
- Keep `.account-trigger` visible and the toggle assertions.

- [ ] **Step 3: Update the collapse test**

- After collapsing: assert every `.el-menu-item-group__title` is hidden and the first menu item still centers its icon.
- After expanding: assert `平台管理` is visible again.

- [ ] **Step 4: Update the mobile test**

- Assert `.el-menu-item-group__title` count is 0.
- Assert `.crumb-root` is hidden and `.topbar-mark` is visible.
- Assert the visual order: `.app-topbar` top < `.app-sidebar` top < `.app-main` top.
- Scroll the horizontal menu to the end and assert the last item is in the viewport:
  ```ts
  await page.locator('.sidebar-scroll .el-scrollbar__wrap').evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  await expect(page.getByRole('menuitem', { name: '租户管理', exact: true })).toBeInViewport()
  ```
- Keep the no-horizontal-page-overflow assertion.

- [ ] **Step 5: Update the account menu test**

- Open the account menu and assert only `账号安全` and `退出登录`; `工作概览` and `切换至…` must not appear.
- Keep the `账号安全` click landing on `/admin/account/security`.

- [ ] **Step 6: Add workspace switching and permission tests**

```ts
test('switches workspace from the topbar', async ({ page }) => {
  await seedSession(page)
  await page.goto('/admin')

  await page.getByRole('button', { name: '切换工作区' }).click()
  await page.getByRole('menuitem', { name: '用户工作区' }).click()
  await expect(page).toHaveURL(/\/workspace$/)

  await page.getByRole('button', { name: '切换工作区' }).click()
  await page.getByRole('menuitem', { name: '管理控制台' }).click()
  await expect(page).toHaveURL(/\/admin$/)
})

test('hides the platform group when the user has no platform permission', async ({ page }) => {
  await seedSession(page, {
    ...ADMIN_IDENTITY,
    permissions: ADMIN_IDENTITY.permissions.filter(
      (permission) => permission.resource === '/api/v1/users' && permission.action === 'GET',
    ),
  })
  await page.goto('/admin/users')

  await expect(page.locator('.el-menu-item-group__title', { hasText: '平台管理' })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: '用户管理', exact: true })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: '租户管理', exact: true })).toHaveCount(0)
})

test('shows a static workspace label for a user without admin access', async ({ page }) => {
  await seedSession(page, ZERO_ROLE_IDENTITY)
  await page.goto('/workspace')

  await expect(page.locator('.workspace-static')).toContainText('用户工作区')
  await expect(page.locator('.workspace-switch')).toHaveCount(0)
})

test('keeps the page scrollable on a short viewport', async ({ page }) => {
  await page.route('**/api/v1/users**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ code: 0, message: 'ok', data: [], total: 0, page: 1, page_size: 20 }),
    }),
  )
  await page.setViewportSize({ width: 1280, height: 400 })
  await seedSession(page)
  await page.goto('/admin/users')

  expect(
    await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight),
  ).toBe(true)
})
```

- [ ] **Step 7: Update `workspaces.spec.ts`**

Replace the account-menu switch with the topbar switcher:

```ts
await page.getByRole('button', { name: '切换工作区' }).click()
await page.getByRole('menuitem', { name: '管理控制台' }).click()
```

- [ ] **Step 8: Run the navigation e2e**

Run: `bunx playwright test e2e/vue.spec.ts e2e/workspaces.spec.ts`
Expected: all pass.

---

### Task 4: Visual pass, docs and full gates

**Files:**

- Modify: `docs/superpowers/specs/2026-10-22-jimu-hub-workspace-navigation.md` (mark superseded)
- Modify: `README.md` (layouts line: mention `AppShell`)

- [ ] **Step 1: Capture the four widths**

Start `bun run dev --host 127.0.0.1`, seed the admin identity, and screenshot `/admin` and `/admin/users` at 1280×900, 1024×800, 822×984 and 390×844. Check:

- 232px sidebar with three group labels at 1280; 64px rail at 822 with labels hidden.
- Topbar shows breadcrumb, workspace switch and account; no overflow.
- At 390: topbar → horizontal nav → content; the nav scrolls to 租户管理.
- Account menu and workspace menu open inside the viewport.

Delete the scratch script afterwards.

- [ ] **Step 2: Check the short viewport visually**

At 1280×400, open `/admin/users` with the mocked empty list from Task 3 and confirm the visible page scrolls with the browser scrollbar, not an inner `.app-main` scrollbar.

- [ ] **Step 3: Update the docs**

- Add a `**已被取代（2026-12-03）。**` banner to the 2026-10-22 navigation spec pointing at the new spec.
- In `README.md`'s structure tree, change the layouts line to `AuthLayout、AppShell（含 PortalLayout / UserLayout 包装）`.

- [ ] **Step 4: Run the full gates**

```bash
bun run check
bun run test:e2e
node ../jimu-design/dist/bin/jimu-ds.js audit src
```

Expected: `check` passes, all Playwright tests pass, audit reports 0 issues.

- [ ] **Step 5: Report**

Summarize the shell, navigation module, tests and screenshot findings. Do not commit.
