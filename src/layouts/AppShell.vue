<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronDown, LogOut, PanelLeft, ShieldCheck } from '@lucide/vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import {
  SURFACES,
  buildNavigation,
  findActiveGroup,
  flattenNavigation,
  switchableSurfaces,
} from '../app/navigation'
import { LOGIN_ROUTE } from '../app/guards/session'
import jimuMark from '../assets/jimu-mark.svg'
import { logout } from '../features/auth/api'
import { getIdentity } from '../shared/auth/session'
import type { AppSurface } from '../shared/auth/surfaces'

interface AppShellProps {
  surface: AppSurface
}

const props = defineProps<AppShellProps>()

const route = useRoute()
const router = useRouter()

const compactMedia =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 1023px)')
    : null
const mobileMedia =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 640px)')
    : null
const sidebarCollapsed = ref(compactMedia?.matches ?? false)
const isMobileViewport = ref(mobileMedia?.matches ?? false)
const menuMode = computed<'vertical' | 'horizontal'>(() =>
  isMobileViewport.value ? 'horizontal' : 'vertical',
)
const menuCollapsed = computed(() => !isMobileViewport.value && sidebarCollapsed.value)

const surfaceMeta = computed(() => SURFACES[props.surface])
const navGroups = computed(() => buildNavigation(props.surface))
const flatItems = computed(() => flattenNavigation(navGroups.value))
const activeGroup = computed(() => findActiveGroup(navGroups.value, route.path))
const switchTargets = computed(() => switchableSurfaces(props.surface))
const currentPageLabel = computed(() =>
  typeof route.meta.navLabel === 'string' ? route.meta.navLabel : surfaceMeta.value.label,
)

const identity = computed(() => getIdentity())
const username = computed(() => identity.value?.user.username ?? '用户')
const role = computed(() => identity.value?.roles[0] ?? '')
const initials = computed(() => Array.from(username.value).slice(0, 1).join('').toUpperCase())

function onViewportChange(event: MediaQueryListEvent): void {
  isMobileViewport.value = event.matches
}

function toggleSidebar(): void {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

onMounted(() => {
  mobileMedia?.addEventListener('change', onViewportChange)
})

onBeforeUnmount(() => {
  mobileMedia?.removeEventListener('change', onViewportChange)
})

async function onLogout(): Promise<void> {
  try {
    await logout()
  } finally {
    await router.push(LOGIN_ROUTE)
  }
}

async function onAccountCommand(command: string): Promise<void> {
  if (command === 'logout') {
    await onLogout()
    return
  }

  if (command === 'security') {
    await router.push(surfaceMeta.value.security)
  }
}

async function onWorkspaceCommand(home: string): Promise<void> {
  await router.push(home)
}
</script>

<template>
  <a class="skip-link" href="#main-content">跳到主要内容</a>

  <div class="app-shell" :class="{ 'is-sidebar-collapsed': sidebarCollapsed }">
    <el-header class="app-topbar">
      <el-button
        class="sidebar-toggle"
        text
        :aria-label="sidebarCollapsed ? '展开导航' : '收起导航'"
        :aria-expanded="!sidebarCollapsed"
        aria-controls="primary-sidebar"
        @click="toggleSidebar"
      >
        <el-icon><PanelLeft :size="16" /></el-icon>
      </el-button>

      <RouterLink class="topbar-mark" :to="surfaceMeta.home" aria-label="Jimu Hub">
        <img :src="jimuMark" alt="" aria-hidden="true" />
      </RouterLink>

      <nav class="topbar-crumbs" aria-label="面包屑">
        <RouterLink class="crumb-root" :to="surfaceMeta.home">{{ surfaceMeta.label }}</RouterLink>
        <template v-if="activeGroup && !isMobileViewport">
          <span class="crumb-sep" aria-hidden="true">/</span>
          <span class="crumb-group">{{ activeGroup.label }}</span>
        </template>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="topbar-current" aria-current="page">{{ currentPageLabel }}</span>
      </nav>

      <div class="topbar-actions">
        <el-dropdown v-if="switchTargets.length" trigger="click" @command="onWorkspaceCommand">
          <button class="workspace-switch" type="button" aria-label="切换工作区">
            <el-icon><component :is="surfaceMeta.icon" :size="16" /></el-icon>
            <span class="workspace-switch-label">{{ surfaceMeta.label }}</span>
            <ChevronDown class="workspace-switch-arrow" :size="14" aria-hidden="true" />
          </button>

          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="target in switchTargets"
                :key="target.id"
                :command="target.home"
              >
                <span class="account-menu-label">
                  <component :is="target.icon" :size="16" aria-hidden="true" />
                  {{ target.label }}
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <span v-else class="workspace-static" :title="surfaceMeta.label">
          <el-icon><component :is="surfaceMeta.icon" :size="16" /></el-icon>
          <span class="workspace-switch-label">{{ surfaceMeta.label }}</span>
        </span>

        <el-dropdown trigger="click" @command="onAccountCommand">
          <button class="account-trigger" type="button" aria-label="打开账户菜单" :title="username">
            <el-avatar class="account-avatar" :size="32" aria-hidden="true">
              {{ initials }}
            </el-avatar>
            <span class="account-copy">
              <strong>{{ username }}</strong>
              <small v-if="role" class="account-role">{{ role }}</small>
            </span>
            <ChevronDown class="account-arrow" :size="14" aria-hidden="true" />
          </button>

          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="security">
                <span class="account-menu-label">
                  <ShieldCheck :size="16" aria-hidden="true" />
                  账号安全
                </span>
              </el-dropdown-item>
              <el-dropdown-item command="logout" divided>
                <span class="account-menu-label">
                  <LogOut :size="16" aria-hidden="true" />
                  退出登录
                </span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>

    <el-aside id="primary-sidebar" class="app-sidebar">
      <RouterLink
        class="brand"
        :aria-label="`Jimu Hub ${surfaceMeta.label}`"
        :to="surfaceMeta.home"
      >
        <img :src="jimuMark" class="brand-mark" alt="" aria-hidden="true" />
        <span class="brand-text">Jimu Hub</span>
      </RouterLink>

      <el-scrollbar class="sidebar-scroll">
        <nav class="sidebar-nav" aria-label="主导航">
          <el-menu
            class="sidebar-menu"
            :default-active="route.path"
            :mode="menuMode"
            :collapse="menuCollapsed"
            :collapse-transition="false"
            :ellipsis="false"
            :router="true"
          >
            <template v-if="isMobileViewport">
              <el-menu-item
                v-for="item in flatItems"
                :key="item.index"
                :index="item.index"
                :aria-label="item.label"
              >
                <el-icon>
                  <component :is="item.icon" />
                </el-icon>
                <template #title>{{ item.label }}</template>
              </el-menu-item>
            </template>

            <template v-else>
              <el-menu-item-group
                v-for="group in navGroups"
                :key="group.label"
                :title="group.label"
              >
                <el-menu-item
                  v-for="item in group.items"
                  :key="item.index"
                  :index="item.index"
                  :aria-label="item.label"
                >
                  <el-icon>
                    <component :is="item.icon" />
                  </el-icon>
                  <template #title>{{ item.label }}</template>
                </el-menu-item>
              </el-menu-item-group>
            </template>
          </el-menu>
        </nav>
      </el-scrollbar>
    </el-aside>

    <el-main id="main-content" class="app-main" tabindex="-1">
      <slot />
    </el-main>
  </div>
</template>

<style scoped>
.app-shell {
  --sidebar-width: var(--ds-side-w);
  display: grid;
  grid-template-areas:
    'side top'
    'side main';
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  grid-template-rows: var(--ds-topbar-h) minmax(0, 1fr);
  min-height: 100vh;
  color: var(--ds-fg);
  background: var(--ds-surface);
}

.app-shell.is-sidebar-collapsed {
  --sidebar-width: var(--ds-side-w-rail);
}

.skip-link {
  position: fixed;
  top: 12px;
  left: 12px;
  z-index: 100;
  padding: 8px 12px;
  color: var(--ds-fg);
  font-size: var(--ds-text-ui);
  text-decoration: none;
  background: var(--ds-bg);
  border: 1px solid var(--ds-accent);
  border-radius: var(--ds-radius);
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: translateY(0);
  outline: 2px solid var(--ds-accent);
  outline-offset: 2px;
}

.app-topbar {
  --el-header-height: var(--ds-topbar-h);
  position: sticky;
  top: 0;
  z-index: var(--ds-z-sticky);
  display: flex;
  grid-area: top;
  gap: var(--ds-space-2);
  align-items: center;
  padding: 0 var(--ds-space-6);
  background: var(--ds-bg);
  border-bottom: 1px solid var(--ds-line);
}

.sidebar-toggle {
  flex: none;
  width: 44px;
  min-height: 44px;
  padding: 0;
}

.topbar-mark {
  display: none;
  flex: none;
}

.topbar-mark img {
  display: block;
  width: 24px;
  height: 24px;
}

.topbar-crumbs {
  display: flex;
  flex: 0 1 auto;
  gap: var(--ds-space-2);
  align-items: center;
  min-width: 0;
  overflow: hidden;
  font-size: var(--ds-text-xs);
  color: var(--ds-muted);
}

.crumb-root,
.crumb-group,
.crumb-sep {
  flex: none;
  white-space: nowrap;
}

.crumb-root {
  color: var(--ds-muted);
  text-decoration: none;
}

.crumb-root:hover {
  color: var(--ds-fg);
}

.crumb-sep {
  color: var(--ds-muted);
}

.topbar-current {
  overflow: hidden;
  color: var(--ds-fg);
  font-weight: var(--ds-w-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topbar-actions {
  display: flex;
  flex: none;
  gap: var(--ds-space-2);
  align-items: center;
  margin-left: auto;
}

.workspace-switch,
.workspace-static {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  height: 32px;
  padding: 0 6px;
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
  white-space: nowrap;
}

.workspace-switch {
  padding: 0 6px;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 6px;
}

.workspace-switch:hover {
  color: var(--ds-fg);
  background: var(--ds-row-hover);
}

.workspace-switch:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 1px;
}

.workspace-switch-arrow,
.account-arrow {
  flex: none;
  color: var(--ds-muted);
}

.account-trigger {
  display: inline-flex;
  gap: var(--ds-space-2);
  align-items: center;
  height: 44px;
  padding: 4px 8px;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--ds-radius);
}

.account-trigger:hover {
  background: var(--ds-row-hover);
}

.account-trigger:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: 1px;
}

.account-avatar {
  --el-avatar-bg-color: var(--ds-fg);
  --el-avatar-text-color: var(--ds-bg);
  flex: none;
  border-radius: var(--ds-radius-sm);
  font-size: var(--ds-text-xs);
  font-weight: var(--ds-w-medium);
}

.account-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
  max-width: 160px;
  text-align: left;
}

.account-copy strong {
  overflow: hidden;
  color: var(--ds-fg);
  font-size: var(--ds-text-ui);
  font-weight: var(--ds-w-medium);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-role {
  overflow: hidden;
  color: var(--ds-muted);
  font-size: var(--ds-text-xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-menu-label {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}

.app-sidebar {
  --el-aside-width: var(--sidebar-width);
  position: sticky;
  top: 0;
  display: flex;
  flex-direction: column;
  grid-area: side;
  height: 100dvh;
  overflow: hidden;
  background: var(--ds-bg);
  border-right: 1px solid var(--ds-line);
}

.brand {
  display: flex;
  flex: none;
  gap: 10px;
  align-items: center;
  min-height: 72px;
  padding: 0 20px;
  color: var(--ds-fg);
  font-size: var(--ds-text-lead);
  font-weight: var(--ds-w-strong);
  text-decoration: none;
  border-bottom: 1px solid var(--ds-line);
}

.brand:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: -2px;
}

.brand-mark {
  display: block;
  flex: none;
  width: 28px;
  height: 28px;
}

.brand-text {
  line-height: 1;
}

.sidebar-scroll {
  flex: 1;
  min-height: 0;
}

.sidebar-nav {
  padding: var(--ds-space-2) var(--ds-space-2) var(--ds-space-4);
}

.sidebar-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--ds-muted);
  --el-menu-hover-text-color: var(--ds-fg);
  --el-menu-hover-bg-color: var(--ds-surface);
  --el-menu-active-color: var(--ds-fg);
  --el-menu-item-height: 40px;
  --el-menu-item-font-size: var(--ds-text-ui);
  --el-menu-base-level-padding: 10px;
  --el-menu-level-padding: 10px;
  --el-menu-icon-width: 20px;
  --el-menu-border-color: transparent;
  font-size: var(--ds-text-ui);
  border-right: 0;
}

.sidebar-menu.el-menu--collapse {
  width: 100%;
}

.sidebar-menu :deep(.el-menu-item-group__title) {
  padding: var(--ds-space-3) 10px var(--ds-space-1);
  color: var(--ds-muted);
  font-size: var(--ds-text-micro);
  font-weight: var(--ds-w-medium);
  line-height: 1.4;
}

.sidebar-menu :deep(.el-menu-item-group:first-child .el-menu-item-group__title) {
  padding-top: var(--ds-space-1);
}

.sidebar-menu :deep(.el-menu-item) {
  min-height: 40px;
  margin-bottom: 4px;
  border-radius: var(--ds-radius);
}

.sidebar-menu :deep(.el-menu-item .el-icon) {
  margin-right: 10px;
  font-size: 16px;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  position: relative;
  font-weight: var(--ds-w-medium);
  background: var(--ds-accent-soft);
}

.sidebar-menu :deep(.el-menu-item.is-active .el-icon) {
  color: var(--ds-accent);
}

.app-shell.is-sidebar-collapsed .brand {
  justify-content: center;
  padding: 0;
}

.app-shell.is-sidebar-collapsed .brand-text {
  display: none;
}

.app-shell.is-sidebar-collapsed .sidebar-menu :deep(.el-menu-item-group__title) {
  display: none;
}

.app-shell.is-sidebar-collapsed .sidebar-menu :deep(.el-menu-item) {
  justify-content: center;
  padding: 0 !important;
}

.app-shell.is-sidebar-collapsed .sidebar-menu :deep(.el-menu-item .el-icon) {
  margin-right: 0;
}

/* ElMenu centers the collapsed item, but its absolute tooltip trigger keeps horizontal padding. */
.app-shell.is-sidebar-collapsed .sidebar-menu :deep(.el-menu-item .el-menu-tooltip__trigger) {
  justify-content: center;
  padding: 0;
}

.app-main {
  grid-area: main;
  min-width: 0;
  width: min(calc(100% - 64px), var(--ds-content-max));
  padding: 40px 0 48px;
  margin: 0 auto;
  overflow: visible;
  container-name: app-main;
  container-type: inline-size;
}

.app-main:focus-visible {
  outline: 2px solid var(--ds-accent);
  outline-offset: -2px;
}

@media (max-width: 1023px) {
  .app-topbar {
    padding: 0 var(--ds-space-5);
  }

  .app-main {
    width: min(calc(100% - 48px), var(--ds-content-max));
    padding-top: var(--ds-space-6);
  }
}

@media (max-width: 899px) {
  .account-role {
    display: none;
  }
}

@media (max-width: 640px) {
  .app-shell {
    grid-template-areas:
      'top'
      'side'
      'main';
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr);
    min-height: 100dvh;
  }

  .app-topbar {
    padding: 0 var(--ds-space-4);
  }

  .sidebar-toggle,
  .crumb-root {
    display: none;
  }

  .topbar-mark {
    display: block;
  }

  .app-sidebar {
    --el-aside-width: 100%;
    position: static;
    height: auto;
    overflow: visible;
    border-right: 0;
    border-bottom: 1px solid var(--ds-line);
  }

  .brand {
    display: none;
  }

  .sidebar-scroll {
    flex: none;
  }

  .sidebar-nav {
    padding: 0;
  }

  .sidebar-scroll :deep(.el-scrollbar__wrap) {
    overflow-x: auto;
  }

  .sidebar-menu.el-menu--horizontal {
    width: max-content;
    min-width: 100%;
    height: 44px;
    border-bottom: 0;
  }

  .sidebar-menu.el-menu--horizontal :deep(.el-menu-item) {
    height: 44px;
    min-height: 44px;
    margin: 0;
    border-bottom: 2px solid transparent;
    border-radius: 0;
  }

  .sidebar-menu.el-menu--horizontal :deep(.el-menu-item .el-icon) {
    margin-right: 10px;
  }

  .sidebar-menu.el-menu--horizontal :deep(.el-menu-item.is-active) {
    background: transparent;
    border-bottom-color: var(--ds-accent);
  }

  .sidebar-menu.el-menu--horizontal :deep(.el-menu-item.is-active)::before {
    display: none;
  }

  .account-copy,
  .workspace-switch-label {
    display: none;
  }

  .app-main {
    width: min(calc(100% - 32px), var(--ds-content-max));
    padding: 24px 0 32px;
  }
}
</style>
