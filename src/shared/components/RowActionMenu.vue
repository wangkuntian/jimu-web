<script setup lang="ts">
import { MoreHorizontal } from '@lucide/vue'

defineProps<{
  label: string
}>()
</script>

<template>
  <el-dropdown
    class="row-action-menu"
    trigger="click"
    placement="bottom-end"
    popper-class="row-action-menu__popper"
  >
    <button
      class="row-action-menu__trigger"
      type="button"
      :aria-label="`${label}的更多操作`"
      title="更多操作"
      aria-haspopup="menu"
    >
      <MoreHorizontal :size="16" aria-hidden="true" />
    </button>

    <template #dropdown>
      <el-dropdown-menu>
        <slot />
      </el-dropdown-menu>
    </template>
  </el-dropdown>
</template>

<style scoped>
.row-action-menu {
  display: inline-flex;
}

.row-action-menu__trigger {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  color: var(--ds-muted);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
  transition:
    background-color var(--ds-dur-fast) var(--ds-ease-out),
    color var(--ds-dur-fast) var(--ds-ease-out);
}

.row-action-menu__trigger:hover {
  color: var(--ds-fg);
  background: var(--ds-row-hover);
}

.row-action-menu__trigger:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 1px;
}

/* The dropdown is teleported outside the table's clipping and scoped styles. */
:global(.row-action-menu__popper .el-dropdown-menu__item) {
  min-width: 168px;
  height: 32px;
  padding: 0 12px;
  font-size: var(--ds-text-sm);
  line-height: 32px;
}

:global(.row-action-menu__popper .management-action-danger) {
  color: var(--ds-danger);
}

@media (max-width: 640px) {
  .row-action-menu__trigger {
    width: 44px;
    height: 44px;
  }

  :global(.row-action-menu__popper .el-dropdown-menu__item) {
    min-height: 44px;
    line-height: 44px;
  }
}
</style>
