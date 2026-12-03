# Management Pages Design-System Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bring the user, role and tenant management pages onto the jimu-dashboard table/button/status/pagination contracts through one shared component layer.

**Architecture:** Five small shared components (`StatusTag`, `RowActionMenu`, `FilterSegments`, `TablePager`, `TableEmpty`) sit under `src/shared/components/`. The three pages migrate one at a time onto those components and onto remote table-header sorting; `ManagementPage` switches from its own empty panel/pager to the shared pager and table-empty row last, so every earlier task stays green.

**Tech Stack:** Vue 3, Element Plus, Lucide, jimu-dashboard tokens, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-03-management-pages-redesign.md`

## Global Constraints

- Keep every existing query parameter, permission gate, request, route and data-test id unless this plan names the change.
- No new endpoints or product capabilities: no batch selection/batch bar, no per-status counts, no page-size selector, no form-internal redesign (required-label text, field errors, error summaries).
- Keep Element Plus `el-table` / `el-form` / `el-drawer`; do not swap to the library's headless `.rt` markup.
- Keyword search: no separate button. Use `@keydown.enter.prevent="applyKeyword"` on the keyword input so Enter applies exactly once and cannot also trigger implicit form submission. Keep the `ManagementPage` form submit handler for tests and semantics.
- Status values are `'' | 0 | 1`; `0` must survive as a real filter value. Sorting uses the existing `sort` / `order` params; cancel returns to `id desc`.
- Row actions live only in the `⋯` menu; no inline action buttons.
- Remove code this work makes unused (old `ManagementRowActions`, old pagination/empty branches).
- Do not edit `src/styles/design-system/`.
- Do not commit unless the user asks; this plan has no commit steps.
- Per-task verification runs the focused unit/e2e files named in that task; the full gate runs in Task 7.

## Review Focus

1. A user without permission for any row action sees no `⋯` trigger at all; each menu item is independently permission-gated. Pinned by the page unit tests in Tasks 2–4.
2. The status filter's `0` (停用) is a real value: selecting it sends `status=0`; selecting 全部 omits `status`. Pinned by the existing params tests plus the users e2e in Task 2.
3. Enter in the keyword field applies the filter exactly once (no double request from `keyup.enter` plus form submit). Pinned by the users e2e in Task 2.
4. Sorting: ascending → descending → cancel returns to `id desc` and resets page 1. Pinned by the users and tenants e2e in Tasks 2 and 4.
5. Empty table: the header stays, the 56px empty row carries the permitted create action, and no pager renders. Pinned by the page e2e in Task 6.
6. Keyboard: `⋯` opens with Enter, the first menu item takes focus, Escape closes and returns focus. Pinned by the management-layout e2e in Task 5.
7. 375px: no horizontal page scroll; segmented control, `⋯` and pager hit areas are at least 44px. Pinned by the management-layout e2e in Task 5.

---

### Task 1: Shared components and their tests

**Files:**

- Create: `src/shared/components/StatusTag.vue`
- Create: `src/shared/components/RowActionMenu.vue`
- Create: `src/shared/components/FilterSegments.vue`
- Create: `src/shared/components/TablePager.vue`
- Create: `src/shared/components/TableEmpty.vue`
- Create: `tests/unit/management-shared.spec.ts`
- Create: `tests/unit/row-action-menu.spec.ts`

**Interfaces:**

- `StatusTag` props: `{ tone: 'go' | 'ok' | 'warn' | 'danger' | 'dim'; label: string; size?: 'sm' | 'md' }`.
- `RowActionMenu` props: `{ label: string }`; default slot renders `el-dropdown-item`s.
- `FilterSegments` props: `{ modelValue: string | number; options: { label: string; value: string | number }[]; ariaLabel: string }`; emits `update:modelValue`.
- `TablePager` props: `{ page: number; pageSize: number; total: number; ariaLabel?: string; testId?: string }`; emits `update:page`.
- `TableEmpty` props: `{ label: string }`; default slot is the optional action.

- [ ] **Step 1: Write the failing shared tests**

```ts
import { mount } from '@vue/test-utils'
import ElementPlus, { ElPagination } from 'element-plus'
import { describe, expect, it } from 'vitest'

import FilterSegments from '../../src/shared/components/FilterSegments.vue'
import StatusTag from '../../src/shared/components/StatusTag.vue'
import TableEmpty from '../../src/shared/components/TableEmpty.vue'
import TablePager from '../../src/shared/components/TablePager.vue'

describe('management shared components', () => {
  it('renders a filled status dot for enabled and a hollow one for disabled', () => {
    const ok = mount(StatusTag, { props: { tone: 'ok', label: '启用' } })
    const dim = mount(StatusTag, { props: { tone: 'dim', label: '停用' } })

    expect(ok.classes()).toContain('status-tag--ok')
    expect(ok.text()).toBe('启用')
    expect(dim.classes()).toContain('status-tag--dim')
    expect(dim.get('.status-tag__dot').exists()).toBe(true)
  })

  it('marks the active segment and emits the clicked value', async () => {
    const wrapper = mount(FilterSegments, {
      props: {
        modelValue: '',
        options: [
          { label: '全部', value: '' },
          { label: '启用', value: 1 },
          { label: '停用', value: 0 },
        ],
        ariaLabel: '状态筛选',
      },
    })

    expect(wrapper.get('[aria-pressed="true"]').text()).toBe('全部')
    await wrapper.findAll('button')[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([[0]])
  })

  it('shows the total and page size and forwards page changes', () => {
    const wrapper = mount(TablePager, {
      props: { page: 1, pageSize: 20, total: 41, testId: 'users-pagination' },
      global: { plugins: [ElementPlus] },
    })

    expect(wrapper.get('[data-test="users-pagination"]').text()).toContain('共 41 条')
    expect(wrapper.text()).toContain('20 条/页')
    const pagination = wrapper.findComponent(ElPagination)
    pagination.vm.$emit('update:current-page', 2)
    expect(wrapper.emitted('update:page')).toEqual([[2]])
  })

  it('renders a table-empty row with its action slot', () => {
    const wrapper = mount(TableEmpty, {
      props: { label: '没有找到符合条件的用户' },
      slots: { default: '<button data-test="empty-create">新建用户</button>' },
    })

    expect(wrapper.text()).toContain('没有找到符合条件的用户')
    expect(wrapper.get('[data-test="empty-create"]').exists()).toBe(true)
  })
})
```

```ts
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import ElementPlus from 'element-plus'
import { expect, it, vi } from 'vitest'

import RowActionMenu from '../../src/shared/components/RowActionMenu.vue'

it('opens the overflow menu from a single labelled trigger and dispatches its action', async () => {
  const onDelete = vi.fn()
  const wrapper = mount(RowActionMenu, {
    attachTo: document.body,
    props: { label: 'Alice' },
    slots: {
      default: defineComponent({
        template: '<el-dropdown-item @click="onDelete">删除</el-dropdown-item>',
        setup: () => ({ onDelete }),
      }),
    },
    global: { plugins: [ElementPlus] },
  })
  try {
    const trigger = wrapper.get('button[aria-haspopup="menu"]')
    expect(trigger.attributes('aria-label')).toBe('Alice的更多操作')
    await trigger.trigger('click')
    await vi.waitFor(() => expect(document.querySelector('[role="menuitem"]')).not.toBeNull())
    ;(document.querySelector('[role="menuitem"]') as HTMLElement).click()
    await vi.waitFor(() => expect(onDelete).toHaveBeenCalledOnce())
  } finally {
    wrapper.unmount()
  }
})
```

- [ ] **Step 2: Run the tests to confirm the components are missing**

Run: `bunx vitest run tests/unit/management-shared.spec.ts tests/unit/row-action-menu.spec.ts`
Expected: FAIL with import errors for the five components.

- [ ] **Step 3: Implement the components**

`StatusTag.vue`: `<span class="status-tag status-tag--{tone} status-tag--{size}"><i class="status-tag__dot" aria-hidden="true" />{{ label }}</span>`.

- Height 20px (`sm`) / 22px (`md`), padding 0 7px, 1px solid `--ds-line`, radius `--ds-radius-xs`, font 11/12, `--ds-w-medium`.
- `ok`: `--ds-ok-ink` text, `--ds-ok-soft` bg, border `color-mix(in srgb, var(--ds-ok) 28%, transparent)`, filled dot.
- `dim`: `--ds-muted` text, `--ds-surface` bg, `--ds-line-soft` border, dot transparent + 1px currentColor border.
- `go`: accent text/soft; `warn`/`danger` per the adapter's `.st--*` values.

`RowActionMenu.vue`: `el-dropdown trigger="click" placement="bottom-end" popper-class="row-action-menu__popper"` with a native `<button class="row-action-menu__trigger" type="button" :aria-label="`${label}的更多操作`" title="更多操作" aria-haspopup="menu"><MoreHorizontal :size="16" /></button>` and `<el-dropdown-menu><slot /></el-dropdown-menu>`.

- Trigger 32×32 transparent, radius 6, muted icon, hover `--ds-row-hover` + fg; mobile 44×44.
- Popper items: min-width 168px, height 32px, padding 0 12px, 13px; `.management-action-danger { color: var(--ds-danger) }`.

`FilterSegments.vue`: `role="group"`, buttons with `:aria-pressed="option.value === modelValue"`, class `is-active`, `type="button"`.

- 30px high, 1px `--ds-line`, radius 6, divider between items; active `--ds-row-selected`, fg, 500; mobile 44px; focus ring 2px accent.

`TablePager.vue`: wrapper `.table-pager` with `[data-test]`, a `span` `共 {total} 条 · {pageSize} 条/页`, and `el-pagination` with `layout="prev, pager, next"`, `:pager-count="5"`, `@update:current-page`.

- Right aligned, gap 16; `.el-pager li` / prev / next 26×26, 1px line border, radius 6; active `--ds-surface-2` + fg; mobile 44×44 with the total on its own row.

`TableEmpty.vue`: 56px min-height flex row, centered, gap 12, `Inbox :size="20"`, muted 14px label, default slot.

- [ ] **Step 4: Run the shared tests until they pass**

Run: `bunx vitest run tests/unit/management-shared.spec.ts tests/unit/row-action-menu.spec.ts`
Expected: 5 passed.

---

### Task 2: Users page

**Files:**

- Modify: `src/features/users/views/UsersView.vue`
- Modify: `tests/unit/users-view.spec.ts`
- Modify: `e2e/users.spec.ts`

**Interfaces:**

- Consumes: Task 1 components.
- Produces: the pattern every other page copies: segmented status, icon create action, `⋯` menu, status tag, remote sorting.

- [ ] **Step 1: Update the unit tests to the new interactions**

In `tests/unit/users-view.spec.ts`:

- Replace the status `<el-select>` interaction with `FilterSegments`: find `[data-test="user-status-filter"]` (keep the test id on the component root) and `$emit('update:modelValue', 0)`, then assert `status: 0` in the last query.
- Replace `findAll('.management-row-actions button')` with `.row-action-menu__trigger` and assert exactly one trigger; every action now comes from the menu.
- Replace direct inline action helpers with a helper that opens `⋯` then clicks the menu item (the existing helper already opens the menu for some tests; adapt it).
- Remove search-button assertions; trigger `[data-test="users-filters"]` submit for keyword filtering.
- Add a sorting test: call the table's `sort-change` event with `{ prop: 'username', order: 'ascending' }`, assert the next query has `sort=username&order=asc`; then `{ order: null }` and assert `sort=id&order=desc` and page 1.
- Keep the permission tests: a user with no update/assign/delete permission must render no `⋯`.

- [ ] **Step 2: Run the users unit tests to confirm failures**

Run: `bunx vitest run tests/unit/users-view.spec.ts`
Expected: FAIL on the status select, row-action button count and search assertions.

- [ ] **Step 3: Update `UsersView.vue`**

- Imports: `Plus` from `@lucide/vue`; `StatusTag`, `RowActionMenu`, `FilterSegments` from `../../shared/components/...` (adjust relative path).
- Remove the status `el-select` form item; replace with:

  ```vue
  <el-form-item label="状态">
    <FilterSegments
      data-test="user-status-filter"
      :model-value="filters.status"
      :options="[
        { label: '全部', value: '' },
        { label: '启用', value: 1 },
        { label: '停用', value: 0 },
      ]"
      aria-label="用户状态筛选"
      @update:model-value="onStatusChange"
    />
  </el-form-item>
  ```

  `onStatusChange(value: string | number)` assigns `filters.status = value as UserStatusFilter` and calls `resetPage()`.

- Remove the `management-filter-actions` form item (搜索 button). Change the keyword input handler to `@keydown.enter.prevent="applyKeyword"` so Enter applies once and does not also submit the form.
- Replace the create button with `<el-button type="primary" class="page-action" :icon="Plus" aria-label="新建用户" title="新建用户" data-test="user-create" @click="openCreate" />`; visibility stays `canCreate && viewState === 'table'`.
- Status cell: `<StatusTag :tone="scope.row.status === 1 ? 'ok' : 'dim'" :label="scope.row.status === 1 ? '启用' : '停用'" />`.
- Action column: `width="88"`; replace `ManagementRowActions` with:

  ```vue
  <RowActionMenu v-if="hasRowActions(scope.row)" :label="scope.row.username">
    <el-dropdown-item v-if="canUpdate(scope.row)" @click="openEdit(scope.row)">编辑</el-dropdown-item>
    <el-dropdown-item v-if="canAssignRoles(scope.row) && canListRoleOptions" @click="openRoles(scope.row)">分配角色</el-dropdown-item>
    <el-dropdown-item v-if="canUpdate(scope.row) && scope.row.status === 1" @click="onStop(scope.row)">停用</el-dropdown-item>
    <el-dropdown-item v-if="canDelete(scope.row)" divided class="management-action-danger" @click="onDelete(scope.row)">删除</el-dropdown-item>
  </RowActionMenu>
  ```

  `hasRowActions(row)` returns true when any of those four conditions holds.

- Sorting: add `sortable="custom"` + `prop="username"` to the 用户 column and `sortable="custom"` to 创建时间; add `@sort-change="onSortChange"` to `el-table`. Handler:

  ```ts
  function onSortChange({
    prop,
    order,
  }: {
    prop: string
    order: 'ascending' | 'descending' | null
  }) {
    if (order === null) {
      filters.sort = 'id'
      filters.order = 'desc'
    } else {
      filters.sort = prop as UserSort
      filters.order = order === 'ascending' ? 'asc' : 'desc'
    }
    resetPage()
  }
  ```

- [ ] **Step 4: Update `e2e/users.spec.ts`**

- Replace the direct `getByRole('button', { name: '编辑', exact: true })` with opening `alice的更多操作` and clicking the `编辑` menuitem.
- Replace `getByRole('button', { name: '搜索' })` clicks with pressing Enter in the keyword input.
- Status filter: clicking the segmented `停用` button instead of the select.
- Empty state assertions move to the Task 6 table-empty text; keep the current empty assertions until Task 6 (the page still uses the old panel).
- Add: select 停用 → assert the last list request has `status=0`; select 全部 → assert it has no `status`.
- Add: press Enter twice? Assert exactly one list request per submit (use the captured request URLs count).

- [ ] **Step 5: Run the users tests**

Run: `bunx vitest run tests/unit/users-view.spec.ts && bunx playwright test e2e/users.spec.ts`
Expected: pass.

---

### Task 3: Roles page

**Files:**

- Modify: `src/features/roles/views/RolesView.vue`
- Modify: `tests/unit/roles-view.spec.ts`
- Modify: `e2e/roles.spec.ts`

**Interfaces:**

- Consumes: Task 1 components and the Task 2 pattern.
- Produces: role-specific menu ordering: permission action first, then edit, stop, delete.

- [ ] **Step 1: Update the unit tests**

- Status filter becomes `FilterSegments` (`data-test="role-status-filter"`, values `''|1|0`).
- Row actions: one `.row-action-menu__trigger`; the permission action is the first menu item; the menu label is `权限` when `canSavePermissions`, otherwise `查看权限`.
- Remove search-button assertions; submit the filter form for keyword.
- Sorting: `name` ascending/descending and cancel → `id desc`.
- Permission gating: system roles keep only the read-only permission item; no edit/stop/delete entries.

- [ ] **Step 2: Run the roles unit tests to confirm failures**

Run: `bunx vitest run tests/unit/roles-view.spec.ts`
Expected: FAIL on status/row-action/search assertions.

- [ ] **Step 3: Update `RolesView.vue`**

- Same filter/status/create-icon/search changes as users (keyword uses `@keydown.enter.prevent`); `onStatusChange` assigns `RoleStatusFilter`.
- Status tag; action column 88.
- Menu:

  ```vue
  <RowActionMenu v-if="hasRowActions(scope.row)" :label="scope.row.name">
    <el-dropdown-item v-if="canViewPermissions(scope.row)" @click="openPermissions(scope.row)">
      {{ canSavePermissions(scope.row) ? '权限' : '查看权限' }}
    </el-dropdown-item>
    <el-dropdown-item v-if="canUpdate(scope.row)" @click="openEdit(scope.row)">编辑</el-dropdown-item>
    <el-dropdown-item v-if="canUpdate(scope.row) && scope.row.status === 1" @click="onStop(scope.row)">停用</el-dropdown-item>
    <el-dropdown-item v-if="canDelete(scope.row)" divided class="management-action-danger" @click="onDelete(scope.row)">删除</el-dropdown-item>
  </RowActionMenu>
  ```

- Sorting on 名称 (`prop="name"`) and 创建时间; handler casts to `RoleSort`.
- Keep the scope/system `el-tag`s.

- [ ] **Step 4: Update `e2e/roles.spec.ts`**

- Open `⋯` before every menu action (permission, edit, stop, delete).
- Remove search button clicks; use Enter.
- Status filter via segment.
- Add the read-only permission case: the menu shows only `查看权限`.

- [ ] **Step 5: Run the roles tests**

Run: `bunx vitest run tests/unit/roles-view.spec.ts && bunx playwright test e2e/roles.spec.ts`
Expected: pass.

---

### Task 4: Tenants page

**Files:**

- Modify: `src/features/tenants/views/TenantsView.vue`
- Modify: `tests/unit/tenants-view.spec.ts`
- Modify: `e2e/tenants.spec.ts`

**Interfaces:**

- Consumes: Task 1 components and the Task 2 pattern.
- Produces: header sorting replaces the two sort/order selects.

- [ ] **Step 1: Update the unit tests**

- Remove the sort/order select tests; add a table `sort-change` test: `code` ascending → `sort=code&order=asc`; cancel → `id desc` and page 1.
- Status filter becomes `FilterSegments` (`data-test="tenant-status"`, values `''|1|0`).
- Row actions: one `.row-action-menu__trigger`; menu items 编辑 / 分配套餐 / 删除.
- Remove search-button assertions; submit the filter form.
- Empty state assertions stay until Task 6.

- [ ] **Step 2: Run the tenants unit tests to confirm failures**

Run: `bunx vitest run tests/unit/tenants-view.spec.ts`
Expected: FAIL on the removed selects, search button and row actions.

- [ ] **Step 3: Update `TenantsView.vue`**

- Remove the 排序/方向 form items; change the keyword input handler to `@keydown.enter.prevent="applyKeyword"`; remove the search button; status becomes `FilterSegments`; create action becomes the `Plus` icon button (`data-test="tenant-create"`).
- Add `sortable="custom"` to 编码 (`prop="code"`) and 创建时间; `@sort-change="onSortChange"`; handler casts to `TenantSort` and resets the page; cancel → `id desc`.
- Status tag; action column 88; menu items 编辑 / 分配套餐 / 删除 with the existing permission gates.
- Remove `:loading-rows="4"` (ManagementPage's default becomes 3 in Task 5).

- [ ] **Step 4: Update `e2e/tenants.spec.ts`**

- Remove sort/order select interactions; add header sorting: click 编码 → assert `sort=code&order=asc`, click again → `desc`, third → `id desc`.
- Remove search button; use Enter.
- Status via segment; row actions via `⋯`.

- [ ] **Step 5: Run the tenants tests**

Run: `bunx vitest run tests/unit/tenants-view.spec.ts && bunx playwright test e2e/tenants.spec.ts`
Expected: pass.

---

### Task 5: `ManagementPage` shell, pager and the cross-page e2e

**Files:**

- Modify: `src/shared/components/ManagementPage.vue`
- Modify: `tests/unit/management-page.spec.ts`
- Modify: `tests/unit/users-view.spec.ts`, `roles-view.spec.ts`, `tenants-view.spec.ts` (pagination helpers only)
- Modify: `e2e/management-layout.spec.ts`

**Interfaces:**

- Consumes: `TablePager`.
- Produces: shared page head without the eyebrow; 3-row skeleton; `TablePager` inside the footer; unchanged states except empty (Task 6).

- [ ] **Step 1: Update the tests**

- `management-page.spec.ts`: remove the eyebrow assertion; expect `TablePager` (not `ElPagination`) inside `[data-test="users-pagination"]`; assert the total text and `update:page`; assert the default skeleton rows are 3; keep the filter form submit and the empty panel assertions for now.
- The three page specs' `emitPage` helpers: find `[data-test="${prefix}-pagination"]` (now `TablePager`) and emit `update:page` instead of `update:current-page` / `current-change`.
- `management-layout.spec.ts`: rewrite the shared assertions:
  - Page head action is one icon button with an `aria-label` matching `/新建/`.
  - No `搜索` button in the filters.
  - Filter alignment includes `.filter-segments` alongside inputs/selects.
  - One `.row-action-menu__trigger`; Enter opens the menu; first item focused; Escape returns focus.
  - Footer right-aligned; pager text `共 141 条 · 20 条/页`; prev/next same y.
  - Mobile (390/375): no horizontal scroll; `.filter-segments__item`, `.row-action-menu__trigger`, pager buttons ≥44px.
  - Pager still advances with `.el-pager li.is-active` and the current page stays inside `.el-pager`.

- [ ] **Step 2: Run the focused tests to confirm failures**

Run: `bunx vitest run tests/unit/management-page.spec.ts`
Expected: FAIL on the eyebrow/pager/loading assertions.

- [ ] **Step 3: Update `ManagementPage.vue`**

- Delete the `.management-eyebrow` element and its styles.
- Replace the `<el-pagination>` block with:

  ```vue
  <TablePager
    :page="page"
    :page-size="pageSize"
    :total="total"
    :aria-label="`${title}分页`"
    :test-id="`${testIdPrefix}-pagination`"
    @update:page="emit('update:page', $event)"
  />
  ```

  Keep the `el-config-provider :locale="zhCn"` wrapper and the `.management-footer`.

- Change the default `loadingRows` to 3 (remove the prop or keep the prop default 3; tenants no longer passes 4).
- Keep the old empty panel and the `management-filter-actions` CSS in this task; Task 6 removes them.
- Add `.management-heading-actions :deep(.page-action) { width: 32px; height: 32px; padding: 0; border-radius: var(--ds-radius); }`.

- [ ] **Step 4: Run the focused tests**

Run: `bunx vitest run tests/unit/management-page.spec.ts tests/unit/users-view.spec.ts tests/unit/roles-view.spec.ts tests/unit/tenants-view.spec.ts && bunx playwright test e2e/management-layout.spec.ts`
Expected: pass.

---

### Task 6: Table-empty row, cleanup and docs

**Files:**

- Modify: `src/shared/components/ManagementPage.vue`
- Modify: `src/features/users/views/UsersView.vue`, `roles/views/RolesView.vue`, `tenants/views/TenantsView.vue`
- Delete: `src/shared/components/ManagementRowActions.vue`
- Delete: `tests/unit/management-row-actions.spec.ts`
- Modify: `tests/unit/management-page.spec.ts`, `users-view.spec.ts`, `roles-view.spec.ts`, `tenants-view.spec.ts`
- Modify: `e2e/users.spec.ts`, `roles.spec.ts`, `tenants.spec.ts`
- Modify: `DESIGN.md`

- [ ] **Step 1: Update the tests to the table-empty row**

- `management-page.spec.ts`: `state: 'empty'` now renders `[data-test="users-table"]` (the table slot), no `users-empty` panel; the pager is absent when total 0.
- Page unit tests: empty assertions target the table + `TableEmpty` text; remove `users-empty`/`roles-empty`/`tenants-empty` expectations; the create action in the empty row is permission-gated.
- Page e2e: open the empty list, assert the table header is visible, the empty text is inside the table, the create action is visible only with POST permission, and no pager.
- `DESIGN.md`: update the table/empty-state lines to the 56px in-table empty row and the 26px pager text.

- [ ] **Step 2: Run the focused tests to confirm failures**

Run: `bunx vitest run tests/unit/management-page.spec.ts tests/unit/users-view.spec.ts tests/unit/roles-view.spec.ts tests/unit/tenants-view.spec.ts`
Expected: FAIL on the old empty panel assertions.

- [ ] **Step 3: Implement the empty row**

- `ManagementPage.vue`: remove the `emptyDescription` prop and the `#empty-action` slot; the `v-else-if="state === 'empty'"` branch disappears, so both `table` and `empty` render the `.management-table-scroll` slot. The pager renders only when `total > 0`. Remove the now-unused `.management-filter-actions` CSS.
- Each page's `<el-table>` gets:

  ```vue
  <template #empty>
    <TableEmpty label="没有找到符合条件的用户">
      <el-button v-if="canCreate" type="primary" data-test="user-create" @click="openCreate"
        >新建用户</el-button
      >
    </TableEmpty>
  </template>
  ```

  Roles/tenants use their own label and create permission/test id.

- Delete `ManagementRowActions.vue` and its spec (no imports remain).
- Update page data-test expectations: empty tests now assert the table + text + action.

- [ ] **Step 4: Run the focused tests**

Run: `bunx vitest run tests/unit/management-page.spec.ts tests/unit/users-view.spec.ts tests/unit/roles-view.spec.ts tests/unit/tenants-view.spec.ts && bunx playwright test e2e/users.spec.ts e2e/roles.spec.ts e2e/tenants.spec.ts`
Expected: pass.

---

### Task 7: Visual pass and full gates

**Files:** none unless the screenshots reveal a spacing defect.

- [ ] **Step 1: Capture the three pages at three widths**

Start `bun run dev --host 127.0.0.1`, seed the admin identity, and screenshot `/admin/users`, `/admin/roles`, `/admin/tenants` at 1280×900, 822×984 and 390×844. Check:

- Page head has no eyebrow; one 32px primary icon action.
- Status segments, keyword input, tenant select align on one row at 1280; wrap without overlap at 390.
- Action column is 88px with one `⋯`; status chips are 20px with dot + border.
- Pager text + 26px numbers right-aligned; mobile 44px hit areas.
- Empty list keeps the header and shows the 56px row.
- Open one row menu and one sort indicator at 1280.

Delete the scratch script afterwards.

- [ ] **Step 2: Run the full gates**

```bash
bun run check
bun run test:e2e
node ../jimu-design/dist/bin/jimu-ds.js audit src
```

Expected: all pass; audit 0 issues.

- [ ] **Step 3: Report**

Summarize the shared components, page changes, test updates and screenshot findings. Do not commit.
