import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPermission, PERMISSIONS, ROLES, ROUTE_ROLES } from '../src/config/permissions.js';

test('Game Managers can reach finance requests without general finance access', () => {
  assert.equal(ROUTE_ROLES['/finance'].includes(ROLES.GAME_MANAGER), true);
  assert.equal(hasPermission(ROLES.GAME_MANAGER, PERMISSIONS.REQUEST_DISBURSEMENT), true);
  assert.equal(hasPermission(ROLES.GAME_MANAGER, PERMISSIONS.VIEW_FINANCE), false);
  assert.equal(hasPermission(ROLES.GAME_MANAGER, PERMISSIONS.RECORD_INFLOW), false);
  assert.equal(hasPermission(ROLES.GAME_MANAGER, PERMISSIONS.FINANCE_VERIFY_DISBURSEMENT), false);
  assert.equal(hasPermission(ROLES.GAME_MANAGER, PERMISSIONS.EXECUTIVE_SIGN_DISBURSEMENT), false);
});
