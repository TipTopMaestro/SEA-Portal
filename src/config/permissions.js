// Centralized Role-Based Access Control (RBAC) Configuration

export const ROLES = {
  ADMIN: 'admin',
  EXECUTIVE: 'executive',
  GAME_MANAGER: 'game_manager',
  EVALUATOR: 'evaluator',
  FINANCE_OFFICER: 'finance_officer',
  MEMBER: 'member',
};

export const ROLE_LABELS = {
  admin: 'Administrator',
  executive: 'Executive Officer',
  game_manager: 'Game Manager',
  evaluator: 'Assigned Evaluator',
  finance_officer: 'Finance Officer',
  member: 'General Member',
};

export const PERMISSIONS = {
  // Accounts & HR
  VIEW_HR: 'view_hr',
  APPROVE_ACCOUNTS: 'approve_accounts',
  EDIT_ACCOUNTS: 'edit_accounts',
  DEACTIVATE_ACCOUNTS: 'deactivate_accounts',
  ASSIGN_ANY_ROLE: 'assign_any_role',
  ASSIGN_OFFICER_ROLES: 'assign_officer_roles',
  VIEW_MEMBER_HISTORY: 'view_member_history',
  VIEW_AUDIT_LOGS: 'view_audit_logs',

  // Membership & Dues
  VIEW_MEMBER_ROSTER: 'view_member_roster',
  MANAGE_DUES: 'manage_dues',
  EXPORT_ORG_MEMBERS: 'export_org_members',

  // Tryouts
  VIEW_ALL_TRYOUTS: 'view_all_tryouts',
  VIEW_ASSIGNED_TRYOUTS: 'view_assigned_tryouts',
  MANAGE_TRYOUTS: 'manage_tryouts',
  EVALUATE_ASSIGNED_TRYOUTS: 'evaluate_assigned_tryouts',
  APPROVE_ROSTERS: 'approve_rosters',
  EXPORT_TRYOUTS: 'export_tryouts',

  // Attendance
  VIEW_ALL_ATTENDANCE: 'view_all_attendance',
  HOST_ATTENDANCE: 'host_attendance',
  SCAN_ATTENDANCE: 'scan_attendance',
  EXPORT_ATTENDANCE: 'export_attendance',

  // Finance
  VIEW_FINANCE: 'view_finance',
  RECORD_INFLOW: 'record_inflow',
  REQUEST_DISBURSEMENT: 'request_disbursement',
  FINANCE_VERIFY_DISBURSEMENT: 'finance_verify_disbursement',
  EXECUTIVE_SIGN_DISBURSEMENT: 'executive_sign_disbursement',
  RELEASE_DISBURSEMENT: 'release_disbursement',
  REJECT_DISBURSEMENT: 'reject_disbursement',
  EXPORT_FINANCE_REPORTS: 'export_finance_reports',

  // Dashboards & Reports
  EXPORT_ORG_REPORTS: 'export_org_reports',
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    PERMISSIONS.VIEW_HR,
    PERMISSIONS.APPROVE_ACCOUNTS,
    PERMISSIONS.EDIT_ACCOUNTS,
    PERMISSIONS.DEACTIVATE_ACCOUNTS,
    PERMISSIONS.ASSIGN_ANY_ROLE,
    PERMISSIONS.ASSIGN_OFFICER_ROLES,
    PERMISSIONS.VIEW_MEMBER_HISTORY,
    PERMISSIONS.VIEW_AUDIT_LOGS,
    PERMISSIONS.VIEW_MEMBER_ROSTER,
    PERMISSIONS.EXPORT_ORG_MEMBERS,
    PERMISSIONS.VIEW_ALL_TRYOUTS,
    PERMISSIONS.MANAGE_TRYOUTS,
    PERMISSIONS.APPROVE_ROSTERS,
    PERMISSIONS.EXPORT_TRYOUTS,
    PERMISSIONS.VIEW_ALL_ATTENDANCE,
    PERMISSIONS.EXPORT_ATTENDANCE,
    PERMISSIONS.VIEW_FINANCE,
    PERMISSIONS.EXPORT_FINANCE_REPORTS,
    PERMISSIONS.EXPORT_ORG_REPORTS,
  ],
  [ROLES.EXECUTIVE]: [
    PERMISSIONS.VIEW_MEMBER_ROSTER,
    PERMISSIONS.EXPORT_ORG_MEMBERS,
    PERMISSIONS.VIEW_ALL_TRYOUTS,
    PERMISSIONS.APPROVE_ROSTERS,
    PERMISSIONS.EXPORT_TRYOUTS,
    PERMISSIONS.VIEW_FINANCE,
    PERMISSIONS.REQUEST_DISBURSEMENT,
    PERMISSIONS.EXECUTIVE_SIGN_DISBURSEMENT,
    PERMISSIONS.REJECT_DISBURSEMENT,
    PERMISSIONS.EXPORT_FINANCE_REPORTS,
    PERMISSIONS.EXPORT_ORG_REPORTS,
  ],
  [ROLES.GAME_MANAGER]: [
    PERMISSIONS.VIEW_ASSIGNED_TRYOUTS,
    PERMISSIONS.MANAGE_TRYOUTS,
    PERMISSIONS.EXPORT_TRYOUTS,
    PERMISSIONS.VIEW_ALL_ATTENDANCE,
    PERMISSIONS.HOST_ATTENDANCE,
    PERMISSIONS.SCAN_ATTENDANCE,
    PERMISSIONS.EXPORT_ATTENDANCE,
    PERMISSIONS.REQUEST_DISBURSEMENT,
    PERMISSIONS.EXPORT_ORG_REPORTS,
  ],
  [ROLES.EVALUATOR]: [
    PERMISSIONS.VIEW_ASSIGNED_TRYOUTS,
    PERMISSIONS.EVALUATE_ASSIGNED_TRYOUTS,
  ],
  [ROLES.FINANCE_OFFICER]: [
    PERMISSIONS.VIEW_MEMBER_ROSTER,
    PERMISSIONS.MANAGE_DUES,
    PERMISSIONS.EXPORT_ORG_MEMBERS,
    PERMISSIONS.VIEW_FINANCE,
    PERMISSIONS.RECORD_INFLOW,
    PERMISSIONS.REQUEST_DISBURSEMENT,
    PERMISSIONS.FINANCE_VERIFY_DISBURSEMENT,
    PERMISSIONS.RELEASE_DISBURSEMENT,
    PERMISSIONS.REJECT_DISBURSEMENT,
    PERMISSIONS.EXPORT_FINANCE_REPORTS,
    PERMISSIONS.EXPORT_ORG_REPORTS,
  ],
  [ROLES.MEMBER]: [],
};

export const ROUTE_ROLES = {
  '/dashboard': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.EVALUATOR, ROLES.FINANCE_OFFICER, ROLES.MEMBER],
  '/profile': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.EVALUATOR, ROLES.FINANCE_OFFICER, ROLES.MEMBER],
  '/hr': [ROLES.ADMIN],
  '/membership': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.FINANCE_OFFICER, ROLES.MEMBER],
  '/tryouts': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.EVALUATOR, ROLES.MEMBER],
  '/attendance': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.MEMBER],
  '/finance': [ROLES.ADMIN, ROLES.EXECUTIVE, ROLES.GAME_MANAGER, ROLES.FINANCE_OFFICER],
  '/audit': [ROLES.ADMIN],
};

export const hasPermission = (userOrRole, permission) => {
  const role = typeof userOrRole === 'string' ? userOrRole : userOrRole?.role;
  if (!role) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
};

export const getAssignedGamesForUser = (user) => {
  if (!user) return [];
  if (Array.isArray(user.assignedGames) && user.assignedGames.length > 0) {
    return user.assignedGames;
  }
  return user.primaryGame ? [user.primaryGame] : [];
};
