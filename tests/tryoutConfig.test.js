import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateWeightedScore,
  getNextTryoutStatuses,
  isActiveApplicationStatus,
  normalizeTryoutStatus,
  TRYOUT_GAME_CONFIG,
  validateRosterSelection,
} from '../src/services/tryoutConfig.js';
import { hasPermission, PERMISSIONS, ROLES, ROUTE_ROLES } from '../src/config/permissions.js';

test('game configurations contain the required starting roles and player counts', () => {
  assert.deepEqual(TRYOUT_GAME_CONFIG.Valorant.roles, ['Duelist', 'Initiator', 'Controller', 'Sentinel', 'Flex']);
  assert.deepEqual(TRYOUT_GAME_CONFIG['Mobile Legends: Bang Bang'].roles, ['EXP Lane', 'Gold Lane', 'Mid Lane', 'Jungler', 'Roamer']);
  assert.deepEqual(TRYOUT_GAME_CONFIG['League of Legends: PC'].roles, ['Top', 'Jungle', 'Mid', 'ADC', 'Support']);
  assert.deepEqual(TRYOUT_GAME_CONFIG['Call of Duty: Mobile'].roles, ['Slayer', 'Objective', 'Anchor', 'Support', 'Flex']);
  assert.deepEqual(TRYOUT_GAME_CONFIG['Tekken 8'].roles, ['Character Specialist']);
  Object.values(TRYOUT_GAME_CONFIG).forEach((config) => {
    assert.equal(config.startingPlayers, config.roles.length);
    assert.equal(config.criteria.reduce((sum, criterion) => sum + criterion.weight, 0), 100);
  });
});

test('weighted evaluation score uses configured criterion weights', () => {
  const scores = Object.fromEntries(
    TRYOUT_GAME_CONFIG.Valorant.criteria.map((criterion) => [criterion.key, 8])
  );
  scores.aim = 10;
  assert.equal(calculateWeightedScore('Valorant', scores), 8.3);
  assert.equal(calculateWeightedScore('Unknown game', scores), 0);
});

test('application statuses normalize legacy values and follow the configured workflow', () => {
  assert.equal(normalizeTryoutStatus('Pending'), 'Submitted');
  assert.equal(normalizeTryoutStatus('Accepted'), 'Selected');
  assert.deepEqual(getNextTryoutStatuses('Submitted'), ['Under Review']);
  assert.deepEqual(getNextTryoutStatuses('Shortlisted'), ['Selected', 'Reserve', 'Not Selected']);
  assert.deepEqual(getNextTryoutStatuses('Selected'), []);
  assert.equal(isActiveApplicationStatus('Under Evaluation'), true);
  assert.equal(isActiveApplicationStatus('Not Selected'), false);
});

test('roster submission validates role coverage, player uniqueness, and substitute limits', () => {
  const event = { game: 'Valorant', startingPlayers: 5, substituteSlots: 1 };
  const roles = TRYOUT_GAME_CONFIG.Valorant.roles;
  const roster = {
    starters: roles.map((role, index) => ({ applicationId: `app-${index}`, role })),
    substitutes: [{ applicationId: 'app-sub', role: 'Flex' }],
    captainApplicationId: 'app-0',
  };
  assert.doesNotThrow(() => validateRosterSelection(roster, event));
  assert.throws(() => validateRosterSelection({
    ...roster,
    starters: [{ applicationId: 'app-0', role: 'Duelist' }],
  }, event), /exactly 5/);
  assert.throws(() => validateRosterSelection({
    ...roster,
    substitutes: [{ applicationId: 'app-0', role: 'Flex' }],
  }, event), /more than once/);
  assert.throws(() => validateRosterSelection({
    ...roster,
    substitutes: [
      { applicationId: 'app-sub-1', role: 'Flex' },
      { applicationId: 'app-sub-2', role: 'Flex' },
    ],
  }, event), /up to 1/);
  const teamRoster = {
    starters: roles.map((role, index) => ({
      applicationId: 'team-app',
      memberName: `player-${index}`,
      role,
    })),
    substitutes: [],
    captainApplicationId: 'team-app',
    captainMemberName: 'player-0',
  };
  assert.doesNotThrow(() => validateRosterSelection(teamRoster, event));
  assert.throws(() => validateRosterSelection({
    ...teamRoster,
    starters: teamRoster.starters.map((entry, index) =>
      index === 1 ? { ...entry, memberName: 'player-0' } : entry
    ),
  }, event), /more than once/);
});

test('tryout roles expose only assigned evaluation and approval capabilities', () => {
  assert.equal(hasPermission(ROLES.EVALUATOR, PERMISSIONS.VIEW_ASSIGNED_TRYOUTS), true);
  assert.equal(hasPermission(ROLES.EVALUATOR, PERMISSIONS.EVALUATE_ASSIGNED_TRYOUTS), true);
  assert.equal(hasPermission(ROLES.EVALUATOR, PERMISSIONS.MANAGE_TRYOUTS), false);
  assert.equal(hasPermission(ROLES.EVALUATOR, PERMISSIONS.APPROVE_ROSTERS), false);
  assert.equal(hasPermission(ROLES.EXECUTIVE, PERMISSIONS.APPROVE_ROSTERS), true);
  assert.equal(hasPermission(ROLES.FINANCE_OFFICER, PERMISSIONS.VIEW_ASSIGNED_TRYOUTS), false);
  assert.ok(ROUTE_ROLES['/tryouts'].includes(ROLES.EVALUATOR));
  assert.ok(!ROUTE_ROLES['/tryouts'].includes(ROLES.FINANCE_OFFICER));
});
