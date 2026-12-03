<script setup lang="ts">
export type StatusTone = 'go' | 'ok' | 'warn' | 'danger' | 'dim'

withDefaults(
  defineProps<{
    tone: StatusTone
    label: string
    size?: 'sm' | 'md'
  }>(),
  { size: 'sm' },
)
</script>

<template>
  <span class="status-tag" :class="[`status-tag--${tone}`, `status-tag--${size}`]">
    <i class="status-tag__dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<style scoped>
.status-tag {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  color: var(--ds-fg);
  font-size: var(--ds-text-micro);
  font-weight: var(--ds-w-medium);
  line-height: 1;
  white-space: nowrap;
  background: var(--ds-bg);
  border: 1px solid var(--ds-line);
  border-radius: var(--ds-radius-xs);
}

.status-tag--md {
  height: 22px;
  padding: 0 8px;
  font-size: var(--ds-text-xs);
}

.status-tag__dot {
  flex: none;
  width: 6px;
  height: 6px;
  background: currentColor;
  border-radius: 999px;
}

.status-tag--go {
  color: var(--ds-accent);
  background: var(--ds-accent-soft);
  border-color: color-mix(in srgb, var(--ds-accent) 28%, transparent);
}

.status-tag--ok {
  color: var(--ds-ok-ink);
  background: var(--ds-ok-soft);
  border-color: color-mix(in srgb, var(--ds-ok) 28%, transparent);
}

.status-tag--warn {
  color: var(--ds-warn-ink);
  background: var(--ds-warn-soft);
  border-color: color-mix(in srgb, var(--ds-warn) 30%, transparent);
}

.status-tag--danger {
  color: var(--ds-danger);
  background: var(--ds-danger-soft);
  border-color: color-mix(in srgb, var(--ds-danger) 28%, transparent);
}

.status-tag--dim {
  color: var(--ds-muted);
  background: var(--ds-surface);
  border-color: var(--ds-line-soft);
}

.status-tag--dim .status-tag__dot {
  background: transparent;
  border: 1px solid currentColor;
}
</style>
