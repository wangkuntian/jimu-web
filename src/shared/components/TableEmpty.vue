<script setup lang="ts">
import { Inbox } from '@lucide/vue'

defineProps<{
  label: string
}>()
</script>

<template>
  <div class="table-empty">
    <Inbox :size="20" aria-hidden="true" />
    <span>{{ label }}</span>
    <slot />
  </div>
</template>

<style scoped>
.table-empty {
  display: flex;
  gap: var(--ds-space-3);
  align-items: center;
  justify-content: center;
  min-height: 56px;
  color: var(--ds-muted);
  font-size: var(--ds-text-ui);
  border-radius: var(--ds-radius-sm);
}

.table-empty :deep(.el-button) {
  margin-left: var(--ds-space-1);
}
</style>
