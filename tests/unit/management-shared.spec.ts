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
    expect(dim.find('.status-tag__dot').exists()).toBe(true)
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
    await wrapper.findAll('button')[2]!.trigger('click')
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
    expect(wrapper.find('[data-test="empty-create"]').exists()).toBe(true)
  })
})
