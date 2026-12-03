import type { Component } from 'vue'
import { Building2, House, KeyRound, LayoutGrid, ShieldCheck, Users } from '@lucide/vue'

import { apiResource } from '../shared/api/config'
import { hasPermission } from '../shared/auth/permission'
import { canAccessAdminSurface, type AppSurface } from '../shared/auth/surfaces'

export interface NavItem {
  index: string
  label: string
  icon: Component
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export interface SurfaceMeta {
  id: AppSurface
  label: string
  home: string
  security: string
  icon: Component
}

export const SURFACES: Record<AppSurface, SurfaceMeta> = {
  admin: {
    id: 'admin',
    label: '管理控制台',
    home: '/admin',
    security: '/admin/account/security',
    icon: Building2,
  },
  workspace: {
    id: 'workspace',
    label: '用户工作区',
    home: '/workspace',
    security: '/workspace/account/security',
    icon: LayoutGrid,
  },
}

/** 导航项按权限过滤；无权限时入口不出现，路由本身仍可直达并渲染无权限态。 */
export function buildNavigation(surface: AppSurface): NavGroup[] {
  if (surface === 'workspace') {
    return [
      {
        label: '工作台',
        items: [{ index: '/workspace', label: '工作空间', icon: LayoutGrid }],
      },
      {
        label: '账号',
        items: [{ index: '/workspace/account/security', label: '账号安全', icon: ShieldCheck }],
      },
    ]
  }

  const platform: NavItem[] = []
  if (hasPermission(apiResource('/users'), 'GET')) {
    platform.push({ index: '/admin/users', label: '用户管理', icon: Users })
  }
  if (hasPermission(apiResource('/roles'), 'GET')) {
    platform.push({ index: '/admin/roles', label: '角色管理', icon: KeyRound })
  }
  if (hasPermission(apiResource('/tenants'), 'GET')) {
    platform.push({ index: '/admin/tenants', label: '租户管理', icon: Building2 })
  }

  return [
    {
      label: '工作台',
      items: [{ index: '/admin', label: '工作概览', icon: House }],
    },
    { label: '平台管理', items: platform },
    {
      label: '账号',
      items: [{ index: '/admin/account/security', label: '账号安全', icon: ShieldCheck }],
    },
  ].filter((group) => group.items.length > 0)
}

export function flattenNavigation(groups: NavGroup[]): NavItem[] {
  return groups.flatMap((group) => group.items)
}

/** 面包屑用：取匹配路径最深的一级导航项所在的组。 */
export function findActiveGroup(groups: NavGroup[], path: string): NavGroup | null {
  let best: { group: NavGroup; length: number } | null = null

  for (const group of groups) {
    for (const item of group.items) {
      if (path !== item.index && !path.startsWith(`${item.index}/`)) continue
      if (!best || item.index.length > best.length) {
        best = { group, length: item.index.length }
      }
    }
  }

  return best?.group ?? null
}

/** 顶栏工作区切换的目标；工作区始终可进，管理控制台需要读取权限。 */
export function switchableSurfaces(current: AppSurface): SurfaceMeta[] {
  return Object.values(SURFACES)
    .filter((surface) => surface.id !== current)
    .filter((surface) => surface.id === 'workspace' || canAccessAdminSurface())
}
