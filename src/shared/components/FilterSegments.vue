<script setup lang="ts">
type SegmentValue = string | number

defineProps<{
  modelValue: SegmentValue
  options: { label: string; value: SegmentValue }[]
  ariaLabel: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: SegmentValue]
}>()
</script>

<template>
  <div class="filter-segments" role="group" :aria-label="ariaLabel">
    <button
      v-for="option in options"
      :key="String(option.value)"
      type="button"
      class="filter-segments__item"
      :class="{ 'is-active': option.value === modelValue }"
      :aria-pressed="option.value === modelValue"
      @click="emit('update:modelValue', option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.filter-segments {
  display: inline-flex;
  height: 30px;
  overflow: hidden;
  border: 1px solid var(--ds-line);
  border-radius: 6px;
}

.filter-segments__item {
  height: 28px;
  padding: 0 10px;
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
  white-space: nowrap;
  cursor: pointer;
  background: var(--ds-bg);
  border: 0;
  border-right: 1px solid var(--ds-line);
}

.filter-segments__item:last-child {
  border-right: 0;
}

.filter-segments__item:hover {
  color: var(--ds-fg);
}

.filter-segments__item.is-active {
  color: var(--ds-fg);
  font-weight: var(--ds-w-medium);
  background: var(--ds-row-selected);
}

.filter-segments__item:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: -2px;
}

@media (max-width: 640px) {
  .filter-segments {
    height: auto;
  }

  .filter-segments__item {
    height: 44px;
    padding: 0 12px;
  }
}
</style>
