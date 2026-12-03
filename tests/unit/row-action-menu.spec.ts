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
