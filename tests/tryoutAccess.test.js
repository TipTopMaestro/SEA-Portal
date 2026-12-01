import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPermission, PERMISSIONS, ROLES } from '../src/config/permissions.js';

test('Administrators have the same tryout and evaluation capabilities as Executive Officers', () => {
  const tryoutPermissions = [
    PERMISSIONS.VIEW_ALL_TRYOUTS,
    PERMISSIONS.VIEW_ASSIGNED_TRYOUTS,
    PERMISSIONS.MANAGE_TRYOUTS,
    PERMISSIONS.EVALUATE_ASSIGNED_TRYOUTS,
    PERMISSIONS.APPROVE_ROSTERS,
    PERMISSIONS.EXPORT_TRYOUTS,
  ];

  for (const permission of tryoutPermissions) {
    assert.equal(
      hasPermission(ROLES.ADMIN, permission),
      hasPermission(ROLES.EXECUTIVE, permission),
      `Administrator and Executive Officer should match for ${permission}`
    );
  }
});
