<script setup lang="ts">
import { RouterView } from 'vue-router'

import AppShell from './AppShell.vue'
</script>

<template>
  <AppShell surface="admin">
    <slot>
      <RouterView />
    </slot>
  </AppShell>
</template>
