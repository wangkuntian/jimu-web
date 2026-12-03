import { mount } from '@vue/test-utils'
import ElementPlus, { ElForm, ElSkeleton } from 'element-plus'
import { describe, expect, it } from 'vitest'

import ManagementPage from '../../src/shared/components/ManagementPage.vue'
import TablePager from '../../src/shared/components/TablePager.vue'

function mountPage(
  state: 'forbidden' | 'identity-error' | 'loading' | 'error' | 'empty' | 'table',
  total = 41,
) {
  return mount(ManagementPage, {
    props: {
      title: '用户管理',
      description: '管理平台用户、所属租户与访问角色。',
      titleId: 'users-title',
      testIdPrefix: 'users',
      state,
      forbiddenTitle: '没有访问用户管理的权限',
      forbiddenDescription: '请分配 /api/v1/users 的 GET 权限',
      errorMessage: '加载用户列表失败',
      errorRequestId: 'req-users',
      total,
      page: 1,
      pageSize: 20,
    },
    slots: {
      actions: '<button data-test="users-heading-create">新建用户</button>',
      filters: `
        <el-form-item label="用户名">
          <el-input data-test="users-filter" />
        </el-form-item>
      `,
      table: '<div data-test="users-slot-table">alice</div>',
      dialogs: '<div data-test="users-dialogs">dialog</div>',
    },
    global: {
      plugins: [ElementPlus],
    },
  })
}

describe('ManagementPage', () => {
  it('separates page actions from labeled filters and submits the search form', async () => {
    const wrapper = mountPage('table')

    expect(wrapper.find('.management-heading [data-test="users-heading-create"]').exists()).toBe(
      true,
    )
    expect(wrapper.findComponent(ElForm).props('labelPosition')).toBe('top')
    expect(wrapper.findComponent(ElForm).props('inline')).toBe(false)
    await wrapper.get('[data-test="users-filters"]').trigger('submit')
    expect(wrapper.emitted('filter-submit')).toEqual([[]])
  })

  it('places the shared pager in a footer', () => {
    const wrapper = mountPage('table')

    expect(wrapper.find('.management-footer [data-test="users-pagination"]').exists()).toBe(true)
    expect(wrapper.findComponent(TablePager).props()).toMatchObject({
      page: 1,
      pageSize: 20,
      total: 41,
    })
    expect(wrapper.findComponent(TablePager).props('testId')).toBe('users-pagination')
  })

  it('renders pagination totals and navigation labels in Chinese', () => {
    const wrapper = mountPage('table')

    expect(wrapper.get('[data-test="users-pagination"]').text()).toContain('共 41 条')
    expect(wrapper.get('[data-test="users-pagination"]').text()).toContain('20 条/页')
    expect(wrapper.find('button[aria-label="下一页"]').exists()).toBe(true)
  })

  it('hides page actions when identity or access is unavailable', () => {
    for (const state of ['forbidden', 'identity-error'] as const) {
      const wrapper = mountPage(state)
      expect(wrapper.find('[data-test="users-heading-create"]').exists()).toBe(false)
    }
  })

  it('renders the shared heading, filters, table surface, dialog slot, and pagination', async () => {
    const wrapper = mountPage('table')

    expect(wrapper.get('h1').text()).toBe('用户管理')
    expect(wrapper.text()).toContain('管理平台用户、所属租户与访问角色。')
    expect(wrapper.find('[data-test="users-filters"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="users-filter"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="users-table"]').text()).toContain('alice')
    expect(wrapper.find('[data-test="users-dialogs"]').exists()).toBe(true)

    const pagination = wrapper.findComponent(TablePager)
    expect(pagination.exists()).toBe(true)
    pagination.vm.$emit('update:page', 2)
    expect(wrapper.emitted('update:page')).toEqual([[2]])
  })

  it('renders one shared forbidden state', () => {
    const wrapper = mountPage('forbidden')

    expect(wrapper.find('[data-test="users-forbidden"]').text()).toContain('没有访问用户管理的权限')
    expect(wrapper.find('[data-test="users-filters"]').exists()).toBe(false)
  })

  it('distinguishes an unavailable identity and exposes a retry action', async () => {
    const wrapper = mountPage('identity-error')

    expect(wrapper.find('[data-test="users-identity-error"]').exists()).toBe(true)
    await wrapper.find('[data-test="users-identity-retry"]').trigger('click')
    expect(wrapper.emitted('retry-identity')).toEqual([[]])
  })

  it('renders a retryable list error with the request id', async () => {
    const wrapper = mountPage('error')

    expect(wrapper.find('[data-test="users-error"]').text()).toContain('req-users')
    await wrapper.find('[data-test="users-retry"]').trigger('click')
    expect(wrapper.emitted('retry-list')).toEqual([[]])
  })

  it('keeps filters visible while loading and uses the shared empty slot', () => {
    const loading = mountPage('loading')
    expect(loading.find('[data-test="users-filters"]').exists()).toBe(true)
    expect(loading.find('[data-test="users-loading"]').exists()).toBe(true)
    expect(loading.findComponent(ElSkeleton).props('rows')).toBe(3)

    const empty = mountPage('empty', 0)
    expect(empty.find('[data-test="users-table"]').exists()).toBe(true)
    expect(empty.find('[data-test="users-pagination"]').exists()).toBe(false)
  })
})
