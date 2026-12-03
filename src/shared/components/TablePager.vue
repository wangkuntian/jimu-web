<script setup lang="ts">
defineProps<{
  page: number
  pageSize: number
  total: number
  ariaLabel?: string
  testId?: string
}>()

const emit = defineEmits<{
  'update:page': [page: number]
}>()
</script>

<template>
  <div class="table-pager" :data-test="testId">
    <span class="table-pager__total">共 {{ total }} 条 · {{ pageSize }} 条/页</span>
    <el-pagination
      class="table-pager__control"
      :current-page="page"
      :page-size="pageSize"
      :total="total"
      :pager-count="5"
      layout="prev, pager, next"
      :aria-label="ariaLabel"
      @update:current-page="emit('update:page', $event)"
    />
  </div>
</template>

<style scoped>
.table-pager {
  display: flex;
  flex-wrap: wrap;
  gap: var(--ds-space-4);
  align-items: center;
  justify-content: flex-end;
}

.table-pager__total {
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
}

.table-pager__control {
  --el-pagination-button-height: 26px;
  --el-pagination-button-width: 26px;
  flex: none;
  column-gap: 4px;
}

.table-pager__control :deep(.btn-prev),
.table-pager__control :deep(.btn-next),
.table-pager__control :deep(.el-pager li) {
  min-width: 26px;
  height: 26px;
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
  background: var(--ds-bg);
  border: 1px solid var(--ds-line);
  border-radius: 6px;
}

.table-pager__control :deep(.el-pager li.is-active) {
  color: var(--ds-fg);
  background: var(--ds-surface-2);
  border-color: var(--ds-line);
}

.table-pager__control :deep(.btn-prev:hover),
.table-pager__control :deep(.btn-next:hover),
.table-pager__control :deep(.el-pager li:hover) {
  color: var(--ds-fg);
}

@media (max-width: 640px) {
  .table-pager {
    justify-content: flex-end;
    width: 100%;
  }

  .table-pager__total {
    flex-basis: 100%;
    text-align: right;
  }

  .table-pager__control :deep(.btn-prev),
  .table-pager__control :deep(.btn-next),
  .table-pager__control :deep(.el-pager li) {
    min-width: 44px;
    height: 44px;
    margin: 0;
    font-size: var(--ds-text-ui);
  }
}
</style>
