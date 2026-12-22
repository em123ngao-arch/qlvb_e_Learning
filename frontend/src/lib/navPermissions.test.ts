import { describe, expect, it } from 'vitest';
import { MAIN_MODULES } from './constants';
import { canViewPage, filterModulesByPermission } from './navPermissions';

describe('navPermissions', () => {
  it('allows all modules for superuser/admin permissions', () => {
    const visible = filterModulesByPermission(MAIN_MODULES, true, () => true);
    expect(visible.map((m) => m.id)).toEqual(['dashboard', 'system', 'elearning']);
    const systemMod = visible.find((m) => m.id === 'system');
    expect(systemMod?.subItems.map((s) => s.id)).toEqual(['organizations', 'positions', 'employees', 'roles']);
  });

  it('hides restricted sub-items and empty modules when permissions are missing', () => {
    const allowed = new Set(['view_list_cbnv', 'view_course']);
    const visible = filterModulesByPermission(MAIN_MODULES, true, (code) => allowed.has(code));
    expect(visible.map((m) => m.id)).toEqual(['dashboard', 'system', 'elearning']);
    const systemMod = visible.find((m) => m.id === 'system');
    expect(systemMod?.subItems.map((s) => s.id)).toEqual(['employees']);
    expect(systemMod?.defaultPage).toBe('employees');
    expect(canViewPage('roles', (c) => allowed.has(c))).toBe(false);
    expect(canViewPage('dashboard', () => false)).toBe(true);
  });
});
