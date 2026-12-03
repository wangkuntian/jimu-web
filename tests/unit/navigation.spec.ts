import { afterEach, describe, expect, it } from 'vitest'

import {
  buildNavigation,
  findActiveGroup,
  flattenNavigation,
  switchableSurfaces,
} from '../../src/app/navigation'
import { clearIdentity, saveIdentity } from '../../src/shared/auth/session'

function signIn(permissions: string[], roles: string[] = []) {
  saveIdentity({
    user: {
      id: 1,
      username: 'admin',
      status: 1,
      tenant_id: 1,
      created_at: '2026-10-19T00:00:00Z',
    },
    roles,
    permissions: permissions.map((resource) => ({ resource, action: 'GET' })),
  })
}

describe('navigation', () => {
  afterEach(() => {
    clearIdentity()
  })

  it('groups the admin navigation and drops an empty platform group', () => {
    signIn([])

    expect(buildNavigation('admin').map((group) => group.label)).toEqual(['工作台', '账号'])
  })

  it('keeps only the permitted platform items', () => {
    signIn(['/api/v1/users'])

    const platform = buildNavigation('admin').find((group) => group.label === '平台管理')
    expect(platform?.items.map((item) => item.label)).toEqual(['用户管理'])
  })

  it('returns the workspace groups', () => {
    signIn([])

    expect(
      buildNavigation('workspace').map((group) => ({
        label: group.label,
        items: group.items.map((item) => item.label),
      })),
    ).toEqual([
      { label: '工作台', items: ['工作空间'] },
      { label: '账号', items: ['账号安全'] },
    ])
  })

  it('finds the active group by exact and nested paths', () => {
    signIn(['/api/v1/users', '/api/v1/roles', '/api/v1/tenants'])
    const groups = buildNavigation('admin')

    expect(findActiveGroup(groups, '/admin')?.label).toBe('工作台')
    expect(findActiveGroup(groups, '/admin/users')?.label).toBe('平台管理')
    expect(findActiveGroup(groups, '/admin/users/42')?.label).toBe('平台管理')
    expect(findActiveGroup(groups, '/admin/account/security')?.label).toBe('账号')
    expect(findActiveGroup(groups, '/unknown')).toBeNull()
    expect(flattenNavigation(groups).length).toBeGreaterThan(0)
  })

  it('offers the other surface only when it is reachable', () => {
    signIn([])
    expect(switchableSurfaces('workspace')).toEqual([])
    expect(switchableSurfaces('admin').map((surface) => surface.id)).toEqual(['workspace'])

    signIn(['/api/v1/users'])
    expect(switchableSurfaces('workspace').map((surface) => surface.id)).toEqual(['admin'])
  })
})
