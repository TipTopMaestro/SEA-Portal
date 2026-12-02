import {
  INITIAL_USERS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_TRYOUTS,
  INITIAL_ATTENDANCE_EVENTS,
  INITIAL_ATTENDANCE_RECORDS,
  INITIAL_FINANCE_INFLOWS,
  INITIAL_DISBURSEMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_MEMBERSHIP_PAYMENTS
} from './mockData';
import {
  INITIAL_TRYOUT_EVENTS,
  calculateWeightedScore,
  getNextTryoutStatuses,
  isActiveApplicationStatus,
  normalizeTryoutStatus,
  getRosterSelectionKey,
  TRYOUT_DIVISIONS,
  TRYOUT_GAME_CONFIG,
  validateRosterSelection,
} from './tryoutConfig';
import { hasPermission, PERMISSIONS, ROLES } from '../config/permissions';

// Storage keys
const STORAGE_KEYS = {
  USERS: 'nexus_sea_users',
  ACTIVITY_LOGS: 'nexus_sea_activity_logs',
  TRYOUTS: 'nexus_sea_tryouts',
  TRYOUT_EVENTS: 'nexus_sea_tryout_events',
  ROSTER_PROPOSALS: 'nexus_sea_roster_proposals',
  ATTENDANCE_EVENTS: 'nexus_sea_attendance_events',
  ATTENDANCE_RECORDS: 'nexus_sea_attendance_records',
  FINANCE_INFLOWS: 'nexus_sea_finance_inflows',
  FINANCE_EVENTS: 'nexus_sea_finance_events',
  DISBURSEMENTS: 'nexus_sea_disbursements',
  FINANCIAL_LEDGER: 'nexus_sea_financial_ledger',
  NOTIFICATIONS: 'nexus_sea_notifications',
  MEMBERSHIP_PAYMENTS: 'nexus_sea_membership_payments',
  CURRENT_USER: 'nexus_sea_current_user',
  TOKEN: 'nexus_sea_token'
};

const formatNowTimestamp = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
};

const buildInitialLedger = (inflows, disbursements) => {
  const inflowEntries = inflows.map((inf) => ({
    id: `led_inf_${inf.id}`,
    sourceKey: `inflow_${inf.id}`,
    type: 'credit',
    category: inf.category,
    title: inf.source,
    eventId: inf.eventId || null,
    eventTitle: inf.eventTitle || 'General / Unassigned',
    date: inf.date,
    amount: Number(inf.amount),
    referenceNo: inf.referenceNo || '',
    approvedBy: inf.recordedBy,
    status: 'posted',
  }));
  const disbursementEntries = disbursements
    .filter((d) => d.status === 'executive_signed' || d.status === 'disbursed')
    .map((d) => ({
      id: `led_disb_${d.id}`,
      sourceKey: `disb_${d.id}`,
      type: 'debit',
      category: d.category,
      title: d.title,
      eventId: d.eventId || null,
      eventTitle: d.eventTitle || 'General / Unassigned',
      date: (d.executiveSignedDate || d.disbursedDate || d.requestDate || '').split(' ')[0],
      amount: Number(d.amount),
      referenceNo: d.id.toUpperCase(),
      approvedBy: d.executiveApprover || d.financeApprover || 'Executive',
      status: d.status,
    }));
  return [...disbursementEntries, ...inflowEntries].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || ''))
  );
};

// Initialize localStorage with mock data if not yet present
export const initializeStorage = () => {
  const isFirstVisit = !localStorage.getItem(STORAGE_KEYS.USERS);
  if (isFirstVisit) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOGS)) {
    localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOGS, JSON.stringify(INITIAL_ACTIVITY_LOGS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.TRYOUTS)) {
    localStorage.setItem(STORAGE_KEYS.TRYOUTS, JSON.stringify(INITIAL_TRYOUTS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.TRYOUT_EVENTS)) {
    localStorage.setItem(STORAGE_KEYS.TRYOUT_EVENTS, JSON.stringify(INITIAL_TRYOUT_EVENTS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ROSTER_PROPOSALS)) {
    localStorage.setItem(STORAGE_KEYS.ROSTER_PROPOSALS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ATTENDANCE_EVENTS)) {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE_EVENTS, JSON.stringify(INITIAL_ATTENDANCE_EVENTS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.ATTENDANCE_RECORDS)) {
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE_RECORDS, JSON.stringify(INITIAL_ATTENDANCE_RECORDS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.FINANCE_INFLOWS)) {
    localStorage.setItem(STORAGE_KEYS.FINANCE_INFLOWS, JSON.stringify(INITIAL_FINANCE_INFLOWS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.FINANCE_EVENTS)) {
    localStorage.setItem(STORAGE_KEYS.FINANCE_EVENTS, JSON.stringify([]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.DISBURSEMENTS)) {
    localStorage.setItem(STORAGE_KEYS.DISBURSEMENTS, JSON.stringify(INITIAL_DISBURSEMENTS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.FINANCIAL_LEDGER)) {
    const seededLedger = buildInitialLedger(INITIAL_FINANCE_INFLOWS, INITIAL_DISBURSEMENTS);
    localStorage.setItem(STORAGE_KEYS.FINANCIAL_LEDGER, JSON.stringify(seededLedger));
  }
  if (!localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.MEMBERSHIP_PAYMENTS)) {
    localStorage.setItem(STORAGE_KEYS.MEMBERSHIP_PAYMENTS, JSON.stringify(INITIAL_MEMBERSHIP_PAYMENTS));
  }
  const seededTryout = INITIAL_TRYOUTS.find((tryout) => tryout.id === 'try_01');
  if (seededTryout) {
    correctStoredRecords(STORAGE_KEYS.TRYOUTS, INITIAL_TRYOUTS, {
      try_01: {
        applicantName: seededTryout.applicantName,
        ign: seededTryout.ign,
        studentId: seededTryout.studentId,
        email: seededTryout.email,
        discord: seededTryout.discord,
        eventId: 'tryout_event_val',
        currentRank: seededTryout.currentRank,
        peakRank: seededTryout.peakRank,
      },
      try_02: {
        teamMembers: INITIAL_TRYOUTS.find((tryout) => tryout.id === 'try_02')?.teamMembers || '',
        eventId: 'tryout_event_mlbb',
      },
      try_03: { eventId: 'tryout_event_lol' },
      try_04: { eventId: 'tryout_event_codm' },
      try_05: { eventId: 'tryout_event_tekken' },
    });
    correctStoredRecords(STORAGE_KEYS.ACTIVITY_LOGS, INITIAL_ACTIVITY_LOGS, {
      act_02: {
        details: `Moved ${seededTryout.applicantName} (${seededTryout.ign}) to Shortlisted for ${seededTryout.game} Roster A`,
      },
    });
    correctStoredRecords(STORAGE_KEYS.ATTENDANCE_RECORDS, INITIAL_ATTENDANCE_RECORDS, {
      rec_01: { studentName: seededTryout.applicantName, ign: seededTryout.ign },
      rec_04: { studentName: seededTryout.applicantName, ign: seededTryout.ign },
    });
  }
  const storedTryouts = getStored(STORAGE_KEYS.TRYOUTS, INITIAL_TRYOUTS);
  if (storedTryouts.some((tryout) =>
    tryout.trackerUrl !== undefined ||
    tryout.evidenceName !== undefined ||
    tryout.evidenceDataUrl !== undefined ||
    tryout.availability !== undefined ||
    tryout.notes !== undefined
  )) {
    setStored(STORAGE_KEYS.TRYOUTS, storedTryouts.map((tryout) => {
      const cleanedTryout = { ...tryout };
      delete cleanedTryout.trackerUrl;
      delete cleanedTryout.evidenceName;
      delete cleanedTryout.evidenceDataUrl;
      delete cleanedTryout.availability;
      delete cleanedTryout.notes;
      return cleanedTryout;
    }));
  }
  // Ensure existing stored users have admin user & game manager assignedGames if upgraded from older cache
  try {
    const existingUsers = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
    let changed = false;
    if (!existingUsers.some((u) => u.role === 'admin')) {
      const adminSeed = INITIAL_USERS.find((u) => u.role === 'admin');
      if (adminSeed) {
        existingUsers.unshift(adminSeed);
        changed = true;
      }
    }
    const gmSeed = INITIAL_USERS.find((u) => u.id === 'usr_gm_01');
    existingUsers.forEach((u) => {
      if (u.role === 'game_manager' && !Array.isArray(u.assignedGames)) {
        u.assignedGames = gmSeed?.assignedGames || [u.primaryGame || 'Valorant'];
        changed = true;
      }
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(existingUsers));
    }
  } catch {
    // ignore
  }
};

// Generic read/write helpers
const getStored = (key, fallback) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch (e) {
    console.error('Error reading localStorage for key', key, e);
    return fallback;
  }
};

const setStored = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Error writing localStorage for key', key, e);
    throw new Error('Unable to save changes in this browser. Check available storage and try again.');
  }
};

function correctStoredRecords(storageKey, fallback, corrections) {
  const records = getStored(storageKey, fallback);
  let changed = false;
  const correctedRecords = records.map((record) => {
    const correction = corrections[record.id];
    if (!correction || Object.entries(correction).every(([key, value]) => record[key] === value)) {
      return record;
    }
    changed = true;
    return { ...record, ...correction };
  });
  if (changed) setStored(storageKey, correctedRecords);
}

const hasGameScope = (user, game) => {
  if (user?.role === 'admin') return true;
  const gameKey = String(game || '').toLowerCase();
  if (!gameKey) return false;
  return (user?.assignedGames || []).some((assignedGame) => {
    const assignedKey = String(assignedGame).toLowerCase();
    if (!assignedKey) return false;
    return assignedKey === gameKey || assignedKey.includes(gameKey) || gameKey.includes(assignedKey);
  });
};

const assertGameManager = (user, game) => {
  if (user?.role === 'admin') return;
  if (user?.role !== 'game_manager' || !hasGameScope(user, game)) {
    throw new Error('You are not authorized to manage this game.');
  }
};

const assertEvaluator = (user, event) => {
  if (user?.role === 'admin') return;
  if (user?.role === 'game_manager' && hasGameScope(user, event.game)) return;
  if (
    user?.role === 'evaluator' &&
    event.assignedEvaluatorIds?.includes(user.id) &&
    hasGameScope(user, event.game)
  ) return;
  throw new Error('You are not assigned to evaluate this tryout.');
};

const normalizeTryoutEventData = (data) => {
  if (typeof data.title !== 'string' || !data.title.trim() || !TRYOUT_GAME_CONFIG[data.game]) {
    throw new Error('A title and supported game are required.');
  }
  const startsAt = new Date(data.startsAt).getTime();
  const deadline = new Date(data.applicationDeadline).getTime();
  if (!Number.isFinite(startsAt) || !Number.isFinite(deadline) || deadline > startsAt) {
    throw new Error('Enter valid dates and set the application deadline before the tryout.');
  }
  const startingPlayers = Number(data.startingPlayers);
  const substituteSlots = Number(data.substituteSlots);
  if (!Number.isInteger(startingPlayers) || startingPlayers < 1 ||
      !Number.isInteger(substituteSlots) || substituteSlots < 0) {
    throw new Error('Roster player and substitute counts must be valid whole numbers.');
  }
  if (!TRYOUT_DIVISIONS.includes(data.division)) {
    throw new Error('Choose a supported tryout division.');
  }
  const assignedEvaluatorIds = [...new Set(Array.isArray(data.assignedEvaluatorIds) ? data.assignedEvaluatorIds : [])];
  assignedEvaluatorIds.forEach((evaluatorId) => {
    const evaluator = portalService.getUserById(evaluatorId);
    if (
      !evaluator ||
      !['admin', 'game_manager', 'evaluator'].includes(evaluator.role) ||
      (evaluator.role !== 'admin' && !hasGameScope(evaluator, data.game))
    ) {
      throw new Error('Each evaluator must be assigned to this game.');
    }
  });
  const stages = Array.isArray(data.stages)
    ? data.stages
    : String(data.stages || '').split(',');

  return {
    title: data.title.trim(),
    game: data.game,
    division: data.division,
    format: String(data.format || '').trim() || 'Custom',
    startsAt: data.startsAt,
    applicationDeadline: data.applicationDeadline,
    startingPlayers,
    substituteSlots,
    eligibilityRequirements: String(data.eligibilityRequirements || '').trim(),
    stages: stages.map((stage) => String(stage).trim()).filter(Boolean),
    assignedEvaluatorIds,
  };
};

const getTryoutEvent = (eventId) =>
  portalService.getTryoutEvents().find((event) => event.id === eventId);

const addRosterRevision = (roster, user) => {
  const snapshot = {
    teamName: roster.teamName,
    synergyNotes: roster.synergyNotes,
    starters: roster.starters,
    substitutes: roster.substitutes,
    captainApplicationId: roster.captainApplicationId,
    captainMemberName: roster.captainMemberName,
    status: roster.status,
  };
  return {
    ...roster,
    revisions: [
      ...(roster.revisions || []),
      {
        id: `revision_${Date.now()}`,
        changedBy: user?.name || 'Unknown',
        changedAt: formatNowTimestamp(),
        snapshot,
      },
    ],
  };
};

const validateRosterApplicants = (entries, event, applications) => {
  const playerKeys = [];
  entries.forEach((entry) => {
    const application = applications.find((item) =>
      item.id === entry.applicationId &&
      item.eventId === event.id &&
      item.status === 'Shortlisted'
    );
    if (!application) throw new Error('Roster candidates must be shortlisted applicants for this event.');
    if (application.type === 'team') {
      const members = String(application.teamMembers || '')
        .split(',')
        .map((member) => member.trim().toLowerCase())
        .filter(Boolean);
      if (!entry.memberName || !members.includes(String(entry.memberName).trim().toLowerCase())) {
        throw new Error('Choose a listed member of the shortlisted team application.');
      }
      playerKeys.push(String(entry.memberName).trim().toLowerCase());
    } else if (entry.memberName) {
      throw new Error('Individual applicants cannot be assigned as multiple team members.');
    } else {
      playerKeys.push(String(application.ign || '').trim().toLowerCase());
    }
  });
  if (new Set(playerKeys).size !== playerKeys.length) {
    throw new Error('A player cannot appear more than once in the same roster.');
  }
};

// Service API
export const portalService = {
  // Initialize
  init: initializeStorage,

  // --- AUTH & USERS ---
  getUsers: () => getStored(STORAGE_KEYS.USERS, INITIAL_USERS).map((u) => ({
    ...u,
    accountStatus: u.accountStatus || 'approved',
  })),

  getUserById: (id) => {
    const users = portalService.getUsers();
    return users.find((u) => u.id === id);
  },

  getCurrentUser: () => {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    const saved = getStored(STORAGE_KEYS.CURRENT_USER, null);
    if (token && saved) {
      const fresh = portalService.getUserById(saved.id);
      if (fresh && (fresh.accountStatus || 'approved') === 'approved') {
        return fresh;
      }
      portalService.setCurrentUser(null);
      return null;
    }
    return null;
  },

  setCurrentUser: (user) => {
    setStored(STORAGE_KEYS.CURRENT_USER, user);
    if (user) {
      localStorage.setItem(STORAGE_KEYS.TOKEN, `mock_jwt_token_${user.id}`);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
    }
  },

  loginUser: (identifier, password) => {
    const users = portalService.getUsers();
    const norm = String(identifier || '').trim().toLowerCase();
    const found = users.find(
      (u) =>
        u.email.toLowerCase() === norm ||
        u.studentId.toLowerCase() === norm ||
        u.ign.toLowerCase() === norm
    );

    if (!found) {
      throw new Error('Invalid credentials. Check your email, IGN, or Student ID.');
    }

    if (found.password && found.password !== password) {
      throw new Error('Incorrect password. Please try again.');
    }

    const status = found.accountStatus || 'approved';
    if (status === 'pending') {
      throw new Error('Your account is pending Administrator approval.');
    }
    if (status === 'rejected') {
      throw new Error('Your registration was rejected. Contact an administrator.');
    }
    if (status === 'deactivated') {
      throw new Error('Your account has been deactivated. Contact an administrator.');
    }

    portalService.setCurrentUser(found);
    return found;
  },

  registerUser: (userData) => {
    const users = portalService.getUsers();
    const duplicate = users.find(
      (u) =>
        u.studentId.toLowerCase() === String(userData.studentId || '').trim().toLowerCase() ||
        u.email.toLowerCase() === String(userData.email || '').trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error('A student with this Student ID or Email is already registered.');
    }

    const newUser = {
      id: `usr_mem_${Date.now()}`,
      studentId: userData.studentId.trim(),
      name: userData.name.trim(),
      ign: userData.ign.trim(),
      email: userData.email.trim(),
      password: userData.password,
      role: 'member',
      title: 'Pending Member',
      program: userData.program || 'BS Information Technology',
      yearLevel: userData.yearLevel || '1st Year',
      duesStatus: 'unpaid',
      accountStatus: 'pending',
      joinedDate: new Date().toISOString().split('T')[0],
      avatar: userData.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${userData.ign}`,
      discord: userData.discord || `${userData.ign}#0000`,
      primaryGame: userData.primaryGame || 'Valorant'
    };
    const updated = [newUser, ...users];
    setStored(STORAGE_KEYS.USERS, updated);
    portalService.addActivityLog(
      'System',
      'admin',
      'New Student Registration',
      `${newUser.name} (${newUser.studentId}) submitted registration awaiting approval.`,
      'membership'
    );
    return newUser;
  },

  approveUserAccount: (userId, officerUser) => {
    const users = portalService.getUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    targetUser.accountStatus = 'approved';
    if (targetUser.title === 'Pending Member' || targetUser.title === 'New Applicant') {
      targetUser.title = 'Academy Member';
    }
    setStored(STORAGE_KEYS.USERS, users);

    portalService.addActivityLog(
      officerUser?.name || 'Administrator',
      officerUser?.role || 'admin',
      'Approved Member Account',
      `Approved registration for ${targetUser.name} (${targetUser.studentId}).`,
      'hr'
    );
    return targetUser;
  },

  rejectUserAccount: (userId, reason, officerUser) => {
    const users = portalService.getUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    targetUser.accountStatus = 'rejected';
    targetUser.rejectionReason = reason || 'Incomplete DNSC student credentials.';
    setStored(STORAGE_KEYS.USERS, users);

    portalService.addActivityLog(
      officerUser?.name || 'Administrator',
      officerUser?.role || 'admin',
      'Rejected Member Registration',
      `Rejected account for ${targetUser.name} (${targetUser.studentId}). Reason: ${targetUser.rejectionReason}`,
      'hr'
    );
    return targetUser;
  },

  updateUserAccount: (userId, updates, officerUser) => {
    const users = portalService.getUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    Object.assign(targetUser, {
      name: updates.name?.trim() || targetUser.name,
      studentId: updates.studentId?.trim() || targetUser.studentId,
      email: updates.email?.trim() || targetUser.email,
      ign: updates.ign?.trim() || targetUser.ign,
      discord: updates.discord?.trim() ?? targetUser.discord,
      program: updates.program || targetUser.program,
      yearLevel: updates.yearLevel || targetUser.yearLevel,
      primaryGame: updates.primaryGame || targetUser.primaryGame,
      title: updates.title?.trim() ?? targetUser.title,
    });
    setStored(STORAGE_KEYS.USERS, users);

    const current = portalService.getCurrentUser();
    if (current && current.id === userId) {
      portalService.setCurrentUser(targetUser);
    }

    portalService.addActivityLog(
      officerUser?.name || 'Administrator',
      officerUser?.role || 'admin',
      'Updated Member Account',
      `Updated profile details for ${targetUser.name} (${targetUser.studentId}).`,
      'hr'
    );
    return targetUser;
  },

  toggleUserActivation: (userId, officerUser) => {
    const users = portalService.getUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) throw new Error('User not found');
    if (officerUser && officerUser.id === userId) {
      throw new Error('You cannot deactivate your own active session account.');
    }

    const isDeactivated = targetUser.accountStatus === 'deactivated';
    targetUser.accountStatus = isDeactivated ? 'approved' : 'deactivated';
    setStored(STORAGE_KEYS.USERS, users);

    portalService.addActivityLog(
      officerUser?.name || 'Administrator',
      officerUser?.role || 'admin',
      isDeactivated ? 'Reactivated Member Account' : 'Deactivated Member Account',
      `${isDeactivated ? 'Reactivated' : 'Deactivated'} account for ${targetUser.name} (${targetUser.studentId}).`,
      'hr'
    );
    return targetUser;
  },

  updateUserRole: (userId, newRole, newTitle, officerUser, assignedGames = null) => {
    const users = portalService.getUsers();
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    const oldRole = targetUser.role;
    targetUser.role = newRole;
    if (newTitle) targetUser.title = newTitle;
    if (['game_manager', 'evaluator'].includes(newRole) && Array.isArray(assignedGames) && assignedGames.length > 0) {
      targetUser.assignedGames = assignedGames;
    }

    setStored(STORAGE_KEYS.USERS, users);

    const current = portalService.getCurrentUser();
    if (current && current.id === userId) {
      portalService.setCurrentUser(targetUser);
    }

    portalService.addActivityLog(
      officerUser?.name || 'Executive Officer',
      officerUser?.role || 'executive',
      'Role Assignment Changed',
      `Modified role for ${targetUser.name} (${targetUser.ign}) from ${oldRole.toUpperCase()} to ${newRole.toUpperCase()}. Title: ${newTitle || targetUser.title}`,
      'hr'
    );

    portalService.addNotification({
      targetStudentId: targetUser.studentId,
      title: 'Role Clearance Updated',
      message: `Your role was updated to ${newRole.replace('_', ' ').toUpperCase()} by ${officerUser?.name || 'Administration'}.`,
      type: 'hr',
    });

    return targetUser;
  },

  // --- MEMBERSHIP PAYMENTS & DUES ---
  getMembershipPayments: () => getStored(STORAGE_KEYS.MEMBERSHIP_PAYMENTS, INITIAL_MEMBERSHIP_PAYMENTS),

  submitMembershipPayment: (
    userId,
    { amount = 200, paymentMethod = 'GCash', referenceNo, receiptName, receiptUrl },
    actor
  ) => {
    const users = portalService.getUsers();
    const targetUser = users.find((u) => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    const cleanRef = String(referenceNo || '').trim();
    if (!cleanRef) throw new Error('Payment reference number is required.');
    if (paymentMethod === 'GCash' && !receiptUrl) {
      throw new Error('A GCash receipt image is required.');
    }

    targetUser.duesStatus = 'pending';
    setStored(STORAGE_KEYS.USERS, users);

    const payments = portalService.getMembershipPayments();
    const newPayment = {
      id: `pay_${Date.now()}`,
      userId: targetUser.id,
      studentId: targetUser.studentId,
      studentName: targetUser.name,
      amount: Number(amount) || 200,
      paymentMethod,
      referenceNo: cleanRef,
      receiptName: receiptName || null,
      receiptUrl: receiptUrl || null,
      status: 'pending',
      submittedAt: formatNowTimestamp(),
      verifiedBy: null,
      verifiedAt: null,
    };
    setStored(STORAGE_KEYS.MEMBERSHIP_PAYMENTS, [newPayment, ...payments]);

    const current = portalService.getCurrentUser();
    if (current && current.id === userId) {
      portalService.setCurrentUser(targetUser);
    }

    portalService.addActivityLog(
      actor?.name || targetUser.name,
      actor?.role || targetUser.role,
      'Submitted Dues Payment Proof',
      `${targetUser.name} (${targetUser.studentId}) submitted PHP ${newPayment.amount} via ${paymentMethod} (Ref: ${cleanRef}).`,
      'membership'
    );

    return newPayment;
  },

  updateUserDuesStatus: (userId, duesStatus, officerUser, paymentDetails = {}) => {
    const users = portalService.getUsers();
    const targetUser = users.find(u => u.id === userId);
    if (!targetUser) throw new Error('User not found');

    const prevStatus = targetUser.duesStatus;
    targetUser.duesStatus = duesStatus;
    setStored(STORAGE_KEYS.USERS, users);

    // Update or create membership payment record
    const payments = portalService.getMembershipPayments();
    const existingPending = payments.find((p) => p.userId === userId && p.status === 'pending');
    const method = paymentDetails.paymentMethod || existingPending?.paymentMethod || 'GCash';
    const refNo = paymentDetails.referenceNo?.trim() || existingPending?.referenceNo || `DUES-${targetUser.studentId}`;
    const amount = Number(paymentDetails.amount || existingPending?.amount || 200);

    if (existingPending) {
      existingPending.status = duesStatus;
      existingPending.paymentMethod = method;
      existingPending.referenceNo = refNo;
      if (duesStatus === 'paid') {
        existingPending.verifiedBy = officerUser?.name || 'Finance Officer';
        existingPending.verifiedAt = formatNowTimestamp();
      }
      setStored(STORAGE_KEYS.MEMBERSHIP_PAYMENTS, payments);
    } else if (duesStatus === 'paid') {
      const record = {
        id: `pay_${Date.now()}`,
        userId: targetUser.id,
        studentId: targetUser.studentId,
        studentName: targetUser.name,
        amount,
        paymentMethod: method,
        referenceNo: refNo,
        status: 'paid',
        submittedAt: formatNowTimestamp(),
        verifiedBy: officerUser?.name || 'Finance Officer',
        verifiedAt: formatNowTimestamp(),
      };
      setStored(STORAGE_KEYS.MEMBERSHIP_PAYMENTS, [record, ...payments]);
    }

    // Automatically record cash inflow when verified paid, preventing duplicate ledger entries
    if (duesStatus === 'paid' && prevStatus !== 'paid') {
      const duesSourceKey = `dues_sem1_${targetUser.id}`;
      const existingLedger = portalService.getFinancialLedger();
      if (!existingLedger.some((e) => e.sourceKey === duesSourceKey)) {
        portalService.addInflow(
          {
            sourceKey: duesSourceKey,
            category: 'Membership Dues',
            source: `Semester Dues: ${targetUser.name} (${targetUser.studentId})`,
            amount,
            paymentMethod: method,
            referenceNo: refNo,
            notes: `Verified by officer ${officerUser?.name || 'Finance Officer'}`,
          },
          officerUser || { name: 'Finance Officer', role: 'finance_officer' }
        );
      }
    }

    const current = portalService.getCurrentUser();
    if (current && current.id === userId) {
      portalService.setCurrentUser(targetUser);
    }

    portalService.addActivityLog(
      officerUser?.name || 'Finance Officer',
      officerUser?.role || 'finance_officer',
      'Membership Dues Updated',
      `Updated membership dues for ${targetUser.name} (${targetUser.studentId}) to status: ${duesStatus.toUpperCase()}`,
      'membership'
    );

    portalService.addNotification({
      targetStudentId: targetUser.studentId,
      title: `Membership Dues: ${duesStatus.toUpperCase()}`,
      message: `Your Semester 1 membership dues status was updated to ${duesStatus.toUpperCase()} by ${officerUser?.name || 'Finance Officer'}.`,
      type: 'membership',
    });

    return targetUser;
  },

  getMemberActivityHistory: (targetUser) => {
    if (!targetUser) return { attendance: [], tryouts: [], payments: [], logs: [] };
    const attendance = portalService
      .getAttendanceRecords()
      .filter((r) => r.studentId === targetUser.studentId || r.memberId === targetUser.id);
    const tryouts = portalService
      .getTryouts()
      .filter((t) => t.studentId === targetUser.studentId || t.email === targetUser.email);
    const payments = portalService
      .getMembershipPayments()
      .filter((p) => p.userId === targetUser.id || p.studentId === targetUser.studentId);
    const logs = portalService
      .getActivityLogs()
      .filter(
        (l) =>
          l.officerName === targetUser.name ||
          l.details.includes(targetUser.studentId) ||
          l.details.includes(targetUser.name)
      );
    return { attendance, tryouts, payments, logs };
  },

  // --- HR & ACTIVITY LOGS ---
  getActivityLogs: () => getStored(STORAGE_KEYS.ACTIVITY_LOGS, INITIAL_ACTIVITY_LOGS),
  
  addActivityLog: (officerName, officerRole, action, details, type = 'general') => {
    const logs = portalService.getActivityLogs();
    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')} ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    
    const newEntry = {
      id: `act_${Date.now()}`,
      officerName,
      officerRole,
      action,
      details,
      timestamp,
      type
    };
    const updated = [newEntry, ...logs];
    setStored(STORAGE_KEYS.ACTIVITY_LOGS, updated);
    return newEntry;
  },

  // --- NOTIFICATIONS ---
  getAllNotifications: () => getStored(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),

  getNotificationsForUser: (user) => {
    if (!user) return [];
    return portalService
      .getAllNotifications()
      .filter(
        (n) =>
          (n.targetUserId && n.targetUserId === user.id) ||
          (n.targetStudentId && n.targetStudentId === user.studentId) ||
          (n.targetRole && n.targetRole === user.role)
      );
  },

  addNotification: ({ targetUserId = null, targetStudentId = null, targetRole = null, title, message, type = 'info' }) => {
    const all = portalService.getAllNotifications();
    const item = {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      targetUserId,
      targetStudentId,
      targetRole,
      title,
      message,
      type,
      read: false,
      timestamp: formatNowTimestamp(),
    };
    setStored(STORAGE_KEYS.NOTIFICATIONS, [item, ...all]);
    window.dispatchEvent(new Event('nexus_notifications_updated'));
    return item;
  },

  markNotificationRead: (id) => {
    const all = portalService.getAllNotifications();
    const updated = all.map((n) => (n.id === id ? { ...n, read: true } : n));
    setStored(STORAGE_KEYS.NOTIFICATIONS, updated);
    window.dispatchEvent(new Event('nexus_notifications_updated'));
    return updated;
  },

  markAllNotificationsRead: (user) => {
    if (!user) return [];
    const all = portalService.getAllNotifications();
    const updated = all.map((n) => {
      const isMine =
        (n.targetUserId && n.targetUserId === user.id) ||
        (n.targetStudentId && n.targetStudentId === user.studentId) ||
        (n.targetRole && n.targetRole === user.role);
      return isMine ? { ...n, read: true } : n;
    });
    setStored(STORAGE_KEYS.NOTIFICATIONS, updated);
    window.dispatchEvent(new Event('nexus_notifications_updated'));
    return updated;
  },

  // --- TRYOUTS ---
  getTryouts: () => getStored(STORAGE_KEYS.TRYOUTS, INITIAL_TRYOUTS).map((tryout) => ({
    ...tryout,
    status: normalizeTryoutStatus(tryout.status),
    currentRank: tryout.currentRank || tryout.rank || '',
    peakRank: tryout.peakRank || tryout.rank || '',
  })),

  getTryoutEvents: () => getStored(STORAGE_KEYS.TRYOUT_EVENTS, INITIAL_TRYOUT_EVENTS),

  createTryoutEvent: (data, manager) => {
    assertGameManager(manager, data.game);
    const details = normalizeTryoutEventData(data);
    const event = {
      id: `tryout_event_${Date.now()}`,
      ...details,
      status: data.status === 'open' ? 'open' : 'draft',
      createdById: manager.id,
      createdByName: manager.name,
      createdAt: formatNowTimestamp(),
    };
    const events = portalService.getTryoutEvents();
    setStored(STORAGE_KEYS.TRYOUT_EVENTS, [event, ...events]);
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Created Tryout Event',
      `${event.title} for ${event.game} (${event.division}).`,
      'tryouts'
    );
    return event;
  },

  updateTryoutEvent: (eventId, changes, manager) => {
    const events = portalService.getTryoutEvents();
    const event = events.find((item) => item.id === eventId);
    if (!event) throw new Error('Tryout event not found.');
    assertGameManager(manager, event.game);
    if (changes.game && changes.game !== event.game) {
      throw new Error('A tryout event game cannot be changed after creation.');
    }
    if (changes.status !== undefined && !['draft', 'open', 'closed'].includes(changes.status)) {
      throw new Error('Invalid tryout event status.');
    }
    const details = normalizeTryoutEventData({ ...event, ...changes, game: event.game });
    if (changes.status === 'open' && new Date(details.applicationDeadline) <= new Date()) {
      throw new Error('The application deadline has passed; update it before opening this event.');
    }
    const divisionChanged = details.division !== event.division;
    const scheduleChanged =
      details.startsAt !== event.startsAt ||
      details.applicationDeadline !== event.applicationDeadline;
    Object.assign(event, details, { status: changes.status || event.status });
    event.updatedAt = formatNowTimestamp();
    setStored(STORAGE_KEYS.TRYOUT_EVENTS, events);
    if (divisionChanged) {
      const tryouts = portalService.getTryouts();
      tryouts.forEach((application) => {
        if (application.eventId === event.id) application.division = details.division;
      });
      setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    }
    if (scheduleChanged) {
      portalService.getTryouts()
        .filter((application) => application.eventId === event.id)
        .forEach((application) => portalService.addNotification({
          targetUserId: application.userId || null,
          targetStudentId: application.studentId,
          title: 'Tryout Schedule Updated',
          message: `${event.title} has an updated tryout date or application deadline.`,
          type: 'tryouts',
        }));
    }
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Updated Tryout Event',
      changes.status
        ? `${event.title} was ${event.status}.`
        : `${event.title} details were updated.`,
      'tryouts'
    );
    return event;
  },

  createTryoutApplication: (data, currentUser) => {
    if (currentUser?.role !== 'member' || (currentUser.accountStatus || 'approved') !== 'approved') {
      throw new Error('Only approved members can submit tryout applications.');
    }
    if (!data || typeof data !== 'object') throw new Error('Application details are required.');
    const event = getTryoutEvent(data.eventId);
    if (!event || event.status !== 'open') {
      throw new Error('This tryout is not open for applications.');
    }
    if (new Date(event.applicationDeadline) <= new Date()) {
      throw new Error('The application deadline has passed.');
    }
    if (event.game !== data.game || event.division !== data.division) {
      throw new Error('The selected tryout does not match the game and division.');
    }
    if (!['individual', 'team'].includes(data.type || 'individual')) {
      throw new Error('Choose an individual or team application.');
    }
    if (data.type === 'team' && event.game === 'Tekken 8') {
      throw new Error('Tekken 8 applications are individual entries only.');
    }
    if (data.type === 'team') {
      const teamMembers = String(data.teamMembers || '').split(',').map((member) => member.trim()).filter(Boolean);
      if (teamMembers.length < Number(event.startingPlayers)) {
        throw new Error(`List at least ${event.startingPlayers} team members.`);
      }
      if (new Set(teamMembers.map((member) => member.toLowerCase())).size !== teamMembers.length) {
        throw new Error('Team members must be listed only once.');
      }
    }
    const requiredFields = [data.ign, data.playerId, data.currentRank, data.peakRank];
    if (requiredFields.some((value) => typeof value !== 'string' || !value.trim()) || !data.primaryRole) {
      throw new Error('Complete all required player, rank, and role fields.');
    }
    const roles = TRYOUT_GAME_CONFIG[event.game]?.roles || [];
    if (!roles.includes(data.primaryRole) || (data.secondaryRole && !roles.includes(data.secondaryRole))) {
      throw new Error('Choose a role listed for the selected game.');
    }
    if (event.game === 'Call of Duty: Mobile' && data.gameMode !== 'Multiplayer') {
      throw new Error('CODM tryouts currently support Multiplayer only.');
    }
    const tryouts = portalService.getTryouts();
    const hasDuplicate = tryouts.some((tryout) =>
      tryout.eventId === event.id &&
      tryout.studentId === currentUser.studentId &&
      isActiveApplicationStatus(tryout.status)
    );
    if (hasDuplicate) {
      throw new Error('You already have an active application for this tryout.');
    }
    const newTryout = {
      id: `try_${Date.now()}`,
      userId: currentUser.id,
      applicantName: currentUser.name,
      ign: data.ign.trim(),
      studentId: currentUser.studentId,
      email: currentUser.email,
      discord: currentUser.discord || 'N/A',
      game: event.game,
      eventId: event.id,
      division: event.division,
      type: data.type || 'individual',
      teamMembers: data.type === 'team' ? (data.teamMembers || '').trim() : '',
      playerId: data.playerId.trim(),
      rank: data.currentRank.trim(),
      currentRank: data.currentRank.trim(),
      peakRank: data.peakRank.trim(),
      primaryRole: data.primaryRole,
      secondaryRole: data.secondaryRole || '',
      gameMode: data.gameMode || '',
      preferredCharacter: data.preferredCharacter || '',
      competitiveExperience: data.competitiveExperience?.trim() || '',
      status: 'Submitted',
      appliedDate: new Date().toISOString().split('T')[0],
      scores: null,
      evaluationDetails: null,
      evaluatorNotes: '',
    };
    setStored(STORAGE_KEYS.TRYOUTS, [newTryout, ...tryouts]);

    portalService.addActivityLog(
      currentUser.name,
      currentUser.role,
      'Tryout Application Submitted',
      `${newTryout.applicantName} (${newTryout.ign}) submitted for ${event.title}.`,
      'tryouts'
    );
    portalService.getUsers()
      .filter((user) =>
        (user.role === 'game_manager' && hasGameScope(user, event.game)) ||
        event.assignedEvaluatorIds?.includes(user.id)
      )
      .forEach((manager) => portalService.addNotification({
        targetUserId: manager.id,
        title: 'New Tryout Application',
        message: `${newTryout.applicantName} applied for ${event.game} - ${event.division}.`,
        type: 'tryouts',
      }));
    return newTryout;
  },

  updateTryoutStatus: (tryoutId, newStatus, manager) => {
    const tryouts = portalService.getTryouts();
    const target = tryouts.find((tryout) => tryout.id === tryoutId);
    if (!target) throw new Error('Tryout application not found.');
    assertGameManager(manager, target.game);
    const allowedStatuses = getNextTryoutStatuses(target.status);
    if (!allowedStatuses.includes(newStatus)) {
      throw new Error(`"${newStatus}" is not a valid next stage from "${target.status}".`);
    }
    if (['Selected', 'Reserve'].includes(newStatus)) {
      throw new Error('Final roster selection must be published through the executive approval workflow.');
    }
    const previousStatus = target.status;
    target.status = newStatus;
    target.statusHistory = [
      ...(target.statusHistory || []),
      { status: newStatus, changedBy: manager.name, changedAt: formatNowTimestamp() },
    ];
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Tryout Status Updated',
      `Changed ${target.applicantName} (${target.game}) from "${previousStatus}" to "${newStatus}".`,
      'tryouts'
    );
    portalService.addNotification({
      targetUserId: target.userId || null,
      targetStudentId: target.studentId,
      title: `Tryout Status Updated: ${newStatus}`,
      message: newStatus === 'Scheduled'
        ? `Your ${target.game} tryout is scheduled for ${getTryoutEvent(target.eventId)?.startsAt || 'a date to be confirmed'}.`
        : `Your ${target.game} application status is now "${newStatus}".`,
      type: 'tryouts',
    });
    return target;
  },

  evaluateTryout: (tryoutId, scores, evaluationDetails, evaluator) => {
    const tryouts = portalService.getTryouts();
    const target = tryouts.find((tryout) => tryout.id === tryoutId);
    if (!target) throw new Error('Tryout application not found.');
    const event = getTryoutEvent(target.eventId);
    if (!event) throw new Error('The tryout event for this application no longer exists.');
    assertEvaluator(evaluator, event);
    if (!['Under Evaluation', 'Shortlisted'].includes(target.status)) {
      throw new Error('Move the applicant to Under Evaluation before entering a score.');
    }
    const criteria = TRYOUT_GAME_CONFIG[target.game]?.criteria || [];
    if (!scores || typeof scores !== 'object' || criteria.some((criterion) => {
      const score = Number(scores[criterion.key]);
      return !Number.isFinite(score) || score < 1 || score > 10;
    })) {
      throw new Error('Every evaluation criterion must have a score from 1 to 10.');
    }
    const weightedAverage = calculateWeightedScore(target.game, scores);
    const evaluation = evaluationDetails && typeof evaluationDetails === 'object' ? evaluationDetails : {};
    const details = {
      remarks: String(evaluation.remarks || '').trim(),
      strengths: String(evaluation.strengths || '').trim(),
      weaknesses: String(evaluation.weaknesses || '').trim(),
      recommendation: String(evaluation.recommendation || ''),
      matchResults: String(evaluation.matchResults || '').trim(),
    };
    target.scores = { ...scores, weightedAverage, average: weightedAverage };
    target.evaluationDetails = details;
    target.evaluatorNotes = details.remarks;
    if (details.matchResults) target.matchResults = details.matchResults;
    target.evaluationHistory = [
      ...(target.evaluationHistory || []),
      {
        evaluatorId: evaluator.id,
        evaluatorName: evaluator.name,
        evaluatedAt: formatNowTimestamp(),
        scores: target.scores,
        details,
      },
    ];
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    portalService.addActivityLog(
      evaluator.name,
      evaluator.role,
      'Scored Tryout Evaluation',
      `Evaluated ${target.applicantName} for ${target.game} with weighted score ${weightedAverage}/10.`,
      'tryouts'
    );
    portalService.addNotification({
      targetUserId: target.userId || null,
      targetStudentId: target.studentId,
      title: 'Tryout Evaluation Updated',
      message: `Your ${target.game} evaluation was recorded.`,
      type: 'tryouts',
    });
    return target;
  },

  recordTryoutAttendance: (tryoutId, attendance, manager) => {
    const tryouts = portalService.getTryouts();
    const target = tryouts.find((tryout) => tryout.id === tryoutId);
    if (!target) throw new Error('Tryout application not found.');
    assertGameManager(manager, target.game);
    if (!['present', 'absent'].includes(attendance)) {
      throw new Error('Attendance must be marked present or absent.');
    }
    target.attendance = attendance;
    target.attendanceUpdatedBy = manager.name;
    target.attendanceUpdatedAt = formatNowTimestamp();
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Recorded Tryout Attendance',
      `${target.applicantName} was marked ${attendance} for ${target.game}.`,
      'tryouts'
    );
    return target;
  },

  saveTryoutMatchResult: (tryoutId, matchResults, manager) => {
    const tryouts = portalService.getTryouts();
    const target = tryouts.find((tryout) => tryout.id === tryoutId);
    if (!target) throw new Error('Tryout application not found.');
    assertGameManager(manager, target.game);
    target.matchResults = String(matchResults || '').trim();
    target.matchResultsUpdatedAt = formatNowTimestamp();
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Recorded Tryout Match Result',
      `Updated match result for ${target.applicantName} (${target.game}).`,
      'tryouts'
    );
    return target;
  },

  assignTryoutBatch: (tryoutId, batchName, matchName, manager) => {
    const tryouts = portalService.getTryouts();
    const target = tryouts.find((tryout) => tryout.id === tryoutId);
    if (!target) throw new Error('Tryout application not found.');
    assertGameManager(manager, target.game);
    target.batchName = String(batchName || '').trim();
    target.matchName = String(matchName || '').trim();
    target.queueUpdatedAt = formatNowTimestamp();
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    portalService.addActivityLog(
      manager.name,
      manager.role,
      'Organized Tryout Queue',
      `${target.applicantName} assigned to ${target.batchName || 'no batch'} / ${target.matchName || 'no match'}.`,
      'tryouts'
    );
    return target;
  },

  getRosterProposals: () => getStored(STORAGE_KEYS.ROSTER_PROPOSALS, []),

  createRosterProposal: (data, manager) => {
    if (!data || typeof data !== 'object') throw new Error('Roster details are required.');
    const event = getTryoutEvent(data.eventId);
    if (!event) throw new Error('Tryout event not found.');
    assertGameManager(manager, event.game);
    if (portalService.getRosterProposals().some((proposal) => proposal.eventId === event.id)) {
      throw new Error('A roster proposal already exists for this event. Continue editing its draft instead.');
    }
    const roster = addRosterRevision({
      id: `roster_${Date.now()}`,
      eventId: event.id,
      game: event.game,
      division: event.division,
      teamName: typeof data.teamName === 'string' && data.teamName.trim() ? data.teamName.trim() : `${event.game} Roster`,
      starters: Array.isArray(data.starters) ? data.starters : [],
      substitutes: Array.isArray(data.substitutes) ? data.substitutes : [],
      captainApplicationId: data.captainApplicationId || '',
      captainMemberName: data.captainMemberName || '',
      synergyNotes: data.synergyNotes?.trim() || '',
      status: 'Draft',
      createdById: manager.id,
      createdByName: manager.name,
      createdAt: formatNowTimestamp(),
      revisions: [],
    }, manager);
    const proposals = portalService.getRosterProposals();
    setStored(STORAGE_KEYS.ROSTER_PROPOSALS, [roster, ...proposals]);
    portalService.addActivityLog(manager.name, manager.role, 'Created Roster Draft', `${roster.teamName} for ${event.title}.`, 'tryouts');
    return roster;
  },

  updateRosterDraft: (rosterId, changes, manager) => {
    const updates = changes && typeof changes === 'object' ? changes : {};
    const proposals = portalService.getRosterProposals();
    const roster = proposals.find((item) => item.id === rosterId);
    if (!roster) throw new Error('Roster proposal not found.');
    const event = getTryoutEvent(roster.eventId);
    if (!event) throw new Error('Tryout event not found.');
    if (manager?.role !== 'game_manager') {
      throw new Error('Only a Game Manager can edit roster drafts.');
    }
    assertGameManager(manager, roster.game);
    if (roster.status !== 'Draft') throw new Error('Only draft rosters can be edited.');
    const updatedRoster = addRosterRevision({
      ...roster,
      teamName: typeof updates.teamName === 'string' && updates.teamName.trim() ? updates.teamName.trim() : roster.teamName,
      starters: Array.isArray(updates.starters) ? updates.starters : roster.starters,
      substitutes: Array.isArray(updates.substitutes) ? updates.substitutes : roster.substitutes,
      captainApplicationId: updates.captainApplicationId ?? roster.captainApplicationId,
      captainMemberName: updates.captainMemberName ?? roster.captainMemberName,
      synergyNotes: typeof updates.synergyNotes === 'string' ? updates.synergyNotes.trim() : roster.synergyNotes,
    }, manager);
    const selectedEntries = [...updatedRoster.starters, ...updatedRoster.substitutes];
    if (new Set(selectedEntries.map(getRosterSelectionKey)).size !== selectedEntries.length) {
      throw new Error('A player cannot appear more than once in the same roster.');
    }
    const applications = portalService.getTryouts();
    validateRosterApplicants(selectedEntries, event, applications);
    const updated = proposals.map((item) => item.id === rosterId ? updatedRoster : item);
    setStored(STORAGE_KEYS.ROSTER_PROPOSALS, updated);
    portalService.addActivityLog(manager.name, manager.role, 'Updated Roster Draft', `${updatedRoster.teamName} was revised.`, 'tryouts');
    return updatedRoster;
  },

  submitRosterProposal: (rosterId, manager) => {
    const proposals = portalService.getRosterProposals();
    const roster = proposals.find((item) => item.id === rosterId);
    if (!roster) throw new Error('Roster proposal not found.');
    const event = getTryoutEvent(roster.eventId);
    assertGameManager(manager, roster.game);
    if (!event || roster.status !== 'Draft') throw new Error('Only a draft roster can be submitted.');
    validateRosterSelection(roster, event);
    const applications = portalService.getTryouts();
    validateRosterApplicants([...roster.starters, ...roster.substitutes], event, applications);
    const submitted = addRosterRevision({ ...roster, status: 'Pending Approval' }, manager);
    setStored(STORAGE_KEYS.ROSTER_PROPOSALS, proposals.map((item) => item.id === rosterId ? submitted : item));
    portalService.addActivityLog(manager.name, manager.role, 'Submitted Roster for Approval', `${submitted.teamName} is pending executive approval.`, 'tryouts');
    portalService.addNotification({
      targetRole: 'executive',
      title: 'Roster Approval Requested',
      message: `${submitted.teamName} for ${submitted.game} is pending approval.`,
      type: 'tryouts',
    });
    return submitted;
  },

  approveRosterProposal: (rosterId, executive) => {
    if (!['admin', 'executive'].includes(executive?.role)) {
      throw new Error('Only an Executive Officer or Administrator can approve rosters.');
    }
    return portalService.updateRosterProposalStatus(rosterId, 'Pending Approval', 'Approved', executive);
  },

  publishRosterProposal: (rosterId, executive) => {
    if (!['admin', 'executive'].includes(executive?.role)) {
      throw new Error('Only an Executive Officer or Administrator can publish rosters.');
    }
    const proposals = portalService.getRosterProposals();
    const roster = proposals.find((item) => item.id === rosterId);
    if (!roster || roster.status !== 'Approved') throw new Error('Only approved rosters can be published.');
    const event = getTryoutEvent(roster.eventId);
    if (!event) throw new Error('Tryout event not found.');
    validateRosterSelection(roster, event);
    const tryouts = portalService.getTryouts();
    const selectedEntries = [...roster.starters, ...roster.substitutes];
    validateRosterApplicants(selectedEntries, event, tryouts);
    const starterIds = new Set(roster.starters.map((entry) => entry.applicationId));
    const substituteIds = new Set(roster.substitutes.map((entry) => entry.applicationId));
    const activeStatuses = ['Submitted', 'Under Review', 'Qualified', 'Scheduled', 'Under Evaluation', 'Shortlisted'];
    const teamMemberResults = new Map();
    tryouts
      .filter((application) =>
        application.eventId === event.id &&
        application.type === 'team' &&
        activeStatuses.includes(application.status)
      )
      .forEach((application) => {
        String(application.teamMembers || '').split(',').map((name) => name.trim()).filter(Boolean).forEach((memberName) => {
          const memberKey = `${application.id}:${memberName.toLowerCase()}`;
          teamMemberResults.set(memberKey, { application, memberName, status: 'Not Selected' });
        });
      });
    roster.starters.forEach((entry) => {
      if (entry.memberName) {
        const memberKey = `${entry.applicationId}:${String(entry.memberName).trim().toLowerCase()}`;
        const result = teamMemberResults.get(memberKey);
        if (result) teamMemberResults.set(memberKey, { ...result, entry, status: 'Selected' });
      }
    });
    roster.substitutes.forEach((entry) => {
      if (entry.memberName) {
        const memberKey = `${entry.applicationId}:${String(entry.memberName).trim().toLowerCase()}`;
        const result = teamMemberResults.get(memberKey);
        if (result) teamMemberResults.set(memberKey, { ...result, entry, status: 'Reserve' });
      }
    });
    tryouts.forEach((application) => {
      if (application.eventId !== event.id || !activeStatuses.includes(application.status)) return;
      const nextStatus = starterIds.has(application.id)
        ? 'Selected'
        : substituteIds.has(application.id)
          ? 'Reserve'
          : 'Not Selected';
      application.status = nextStatus;
      application.statusHistory = [
        ...(application.statusHistory || []),
        { status: nextStatus, changedBy: executive.name, changedAt: formatNowTimestamp() },
      ];
      portalService.addNotification({
        targetUserId: application.userId || null,
        targetStudentId: application.studentId,
        title: `Tryout Result: ${nextStatus}`,
        message: nextStatus === 'Selected'
          ? `You were selected as a starter for ${roster.teamName}.`
          : nextStatus === 'Reserve'
            ? `You were selected as a substitute for ${roster.teamName}.`
            : `You were not selected for ${roster.teamName}.`,
        type: 'tryouts',
      });
    });
    teamMemberResults.forEach(({ application, memberName, entry, status }) => {
      const memberAccounts = portalService.getUsers().filter((user) =>
        String(user.ign || '').trim().toLowerCase() === memberName.toLowerCase()
      );
      memberAccounts.forEach((member) => portalService.addNotification({
        targetUserId: member.id,
        title: `Tryout Result: ${status}`,
        message: entry
          ? `You were assigned ${entry.role} for ${roster.teamName}.`
          : `You were not selected for ${roster.teamName}.`,
        type: 'tryouts',
      }));
      if (memberAccounts.length === 0 && entry) {
        portalService.addNotification({
          targetStudentId: application.studentId,
          title: `Team Roster Result: ${roster.teamName}`,
          message: `${memberName} was assigned ${entry.role}.`,
          type: 'tryouts',
        });
      }
    });
    setStored(STORAGE_KEYS.TRYOUTS, tryouts);
    const published = addRosterRevision({ ...roster, status: 'Published' }, executive);
    setStored(STORAGE_KEYS.ROSTER_PROPOSALS, proposals.map((item) => item.id === rosterId ? published : item));
    portalService.addActivityLog(executive.name, executive.role, 'Published Competitive Roster', `${published.teamName} was published.`, 'tryouts');
    return published;
  },

  lockRosterProposal: (rosterId, executive) => {
    if (!['admin', 'executive'].includes(executive?.role)) {
      throw new Error('Only an Executive Officer or Administrator can lock rosters.');
    }
    return portalService.updateRosterProposalStatus(rosterId, 'Published', 'Locked', executive);
  },

  updateRosterProposalStatus: (rosterId, expectedStatus, newStatus, executive) => {
    if (!['admin', 'executive'].includes(executive?.role)) {
      throw new Error('Only an Executive Officer or Administrator can update roster approvals.');
    }
    const proposals = portalService.getRosterProposals();
    const roster = proposals.find((item) => item.id === rosterId);
    if (!roster || roster.status !== expectedStatus) {
      throw new Error(`Only a "${expectedStatus}" roster can move to "${newStatus}".`);
    }
    const updatedRoster = addRosterRevision({ ...roster, status: newStatus }, executive);
    setStored(STORAGE_KEYS.ROSTER_PROPOSALS, proposals.map((item) => item.id === rosterId ? updatedRoster : item));
    portalService.addActivityLog(executive.name, executive.role, `${newStatus} Competitive Roster`, `${updatedRoster.teamName} was ${newStatus.toLowerCase()}.`, 'tryouts');
    return updatedRoster;
  },

  // --- ATTENDANCE & QR CODES ---
  getAttendanceEvents: () => getStored(STORAGE_KEYS.ATTENDANCE_EVENTS, INITIAL_ATTENDANCE_EVENTS),
  getAttendanceRecords: () => getStored(STORAGE_KEYS.ATTENDANCE_RECORDS, INITIAL_ATTENDANCE_RECORDS),

  isEventExpired: (event) => {
    if (!event) return true;
    if (!event.active) return true;
    if (event.expiresAt && new Date(event.expiresAt) < new Date()) return true;
    return false;
  },

  createAttendanceEvent: (eventData, officer) => {
    const events = portalService.getAttendanceEvents();
    const token = `NEXUS-ATT-${eventData.type.toUpperCase()}-${Date.now().toString().slice(-6)}`;
    const newEvent = {
      id: `evt_${Date.now()}`,
      title: eventData.title,
      type: eventData.type,
      location: eventData.location,
      date: eventData.date || new Date().toISOString().split('T')[0],
      time: eventData.time || '14:00 - 17:00',
      qrToken: token,
      expiresAt: eventData.expiresAt || new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      active: true,
      expectedAttendees: Number(eventData.expectedAttendees) || 30,
      createdBy: officer.name
    };
    const updated = [newEvent, ...events];
    setStored(STORAGE_KEYS.ATTENDANCE_EVENTS, updated);

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Created Attendance Event',
      `Launched attendance session "${newEvent.title}" (${newEvent.type}) on ${newEvent.date}.`,
      'attendance'
    );

    return newEvent;
  },

  toggleAttendanceEventStatus: (eventId, active, officer) => {
    const events = portalService.getAttendanceEvents();
    const target = events.find((e) => e.id === eventId);
    if (!target) throw new Error('Event not found');

    target.active = active;
    if (active && (!target.expiresAt || new Date(target.expiresAt) < new Date())) {
      target.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    }
    setStored(STORAGE_KEYS.ATTENDANCE_EVENTS, events);

    portalService.addActivityLog(
      officer?.name || 'Game Manager',
      officer?.role || 'game_manager',
      active ? 'Reopened Attendance Event' : 'Closed Attendance Event',
      `${active ? 'Opened' : 'Closed'} attendance scanning for "${target.title}".`,
      'attendance'
    );
    return target;
  },

  getStudentQRPayload: (user) => {
    if (!user) return '';
    return JSON.stringify({
      type: 'SEA_MEMBER',
      memberId: user.id,
      studentId: user.studentId,
      name: user.name,
      ign: user.ign,
    });
  },

  parseMemberQRPayload: (rawInput) => {
    const raw = String(rawInput || '').trim();
    if (!raw) throw new Error('Please scan a student QR code or enter a Student ID.');

    let candidateId = raw;
    if (raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        candidateId = parsed.studentId || parsed.memberId || '';
      } catch {
        throw new Error('Unrecognized QR payload format.');
      }
    } else if (raw.toUpperCase().startsWith('SEA-MEMBER:')) {
      candidateId = raw.slice('SEA-MEMBER:'.length).trim();
    }

    const users = portalService.getUsers();
    const matchedStudent = users.find(
      (u) =>
        u.studentId.toLowerCase() === String(candidateId).toLowerCase() ||
        u.id.toLowerCase() === String(candidateId).toLowerCase()
    );

    if (!matchedStudent) {
      throw new Error(`No registered student found matching "${candidateId}".`);
    }
    if ((matchedStudent.accountStatus || 'approved') !== 'approved') {
      throw new Error(`Student account for ${matchedStudent.name} is ${matchedStudent.accountStatus} and cannot check in.`);
    }
    return matchedStudent;
  },

  recordOfficerAttendanceScan: (eventId, qrInput, officer, scanMethod = 'Camera QR Scan') => {
    const events = portalService.getAttendanceEvents();
    const matchedEvent = events.find((e) => e.id === eventId);
    if (!matchedEvent) {
      throw new Error('Please select a valid event session.');
    }

    if (portalService.isEventExpired(matchedEvent)) {
      throw new Error(`Event "${matchedEvent.title}" has expired or is closed. Scanning is disabled.`);
    }

    const student = portalService.parseMemberQRPayload(qrInput);
    const records = portalService.getAttendanceRecords();

    const alreadyScanned = records.find(
      (r) => r.eventId === matchedEvent.id && r.studentId === student.studentId
    );
    if (alreadyScanned) {
      throw new Error(
        `Duplicate check-in prevented: ${student.name} (${student.studentId}) already checked into "${matchedEvent.title}" at ${alreadyScanned.scanTimestamp}.`
      );
    }

    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newRecord = {
      id: `rec_${Date.now()}`,
      eventId: matchedEvent.id,
      eventTitle: matchedEvent.title,
      eventDate: matchedEvent.date || timestamp.split(' ')[0],
      memberId: student.id,
      studentId: student.studentId,
      studentName: student.name,
      ign: student.ign,
      scanTimestamp: timestamp,
      status: 'Verified Present',
      scanMethod,
      recordedBy: officer?.name || 'Officer',
    };

    const updated = [newRecord, ...records];
    setStored(STORAGE_KEYS.ATTENDANCE_RECORDS, updated);

    portalService.addActivityLog(
      officer?.name || 'Game Manager',
      officer?.role || 'game_manager',
      'Recorded QR Attendance',
      `Checked in ${student.name} (${student.studentId}) for "${matchedEvent.title}" via ${scanMethod}.`,
      'attendance'
    );

    return {
      record: newRecord,
      event: matchedEvent,
      student,
    };
  },

  recordAttendanceScan: (qrToken, currentUser) => {
    const events = portalService.getAttendanceEvents();
    const matchedEvent = events.find(e => e.qrToken === qrToken);

    if (!matchedEvent) {
      throw new Error('Invalid QR code token. Event not recognized.');
    }

    return portalService.recordOfficerAttendanceScan(
      matchedEvent.id,
      currentUser.studentId,
      currentUser,
      'QR Token Check-In'
    );
  },

  // --- FINANCE & DISBURSEMENTS ---
  getFinanceEvents: () => {
    const attendanceEvents = portalService.getAttendanceEvents();
    const customEvents = getStored(STORAGE_KEYS.FINANCE_EVENTS, []);
    return [...attendanceEvents, ...customEvents].filter(
      (event, index, all) => all.findIndex((candidate) => candidate.id === event.id) === index
    );
  },

  createFinanceEvent: (title, officer) => {
    const normalizedTitle = String(title || '').trim();
    if (!normalizedTitle) throw new Error('Event name is required');

    const existing = portalService.getFinanceEvents().find(
      (event) => event.title.toLowerCase() === normalizedTitle.toLowerCase()
    );
    if (existing) return existing;

    const customEvents = getStored(STORAGE_KEYS.FINANCE_EVENTS, []);
    const newEvent = {
      id: `fin_evt_${Date.now()}`,
      title: normalizedTitle,
      type: 'finance',
      date: new Date().toISOString().split('T')[0],
      createdBy: officer?.name || 'Finance Officer',
      custom: true,
    };
    setStored(STORAGE_KEYS.FINANCE_EVENTS, [...customEvents, newEvent]);
    return newEvent;
  },

  getFinanceInflows: () => getStored(STORAGE_KEYS.FINANCE_INFLOWS, INITIAL_FINANCE_INFLOWS),
  getDisbursements: () => getStored(STORAGE_KEYS.DISBURSEMENTS, INITIAL_DISBURSEMENTS),
  getMyDisbursementSummaries: (requester) => {
    if (requester?.role !== ROLES.GAME_MANAGER) {
      throw new Error('You are not authorized to view Game Manager disbursement requests.');
    }

    return portalService.getDisbursements()
      .filter((disbursement) => (
        disbursement.requestedById
          ? disbursement.requestedById === requester.id
          : disbursement.requestedBy === requester.name
      ))
      .map(({
        id,
        title,
        eventTitle,
        category,
        status,
        requestDate,
        amount,
      }) => ({
        id,
        title,
        eventTitle,
        category,
        status,
        requestDate,
        amount,
      }));
  },
  getFinancialLedger: () =>
    getStored(
      STORAGE_KEYS.FINANCIAL_LEDGER,
      buildInitialLedger(INITIAL_FINANCE_INFLOWS, INITIAL_DISBURSEMENTS)
    ),

  postToLedger: (entry) => {
    const ledger = portalService.getFinancialLedger();
    if (entry.sourceKey && ledger.some((e) => e.sourceKey === entry.sourceKey)) {
      return { posted: false, duplicate: true, entry: ledger.find((e) => e.sourceKey === entry.sourceKey) };
    }
    const newEntry = {
      id: `led_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      ...entry,
    };
    setStored(STORAGE_KEYS.FINANCIAL_LEDGER, [newEntry, ...ledger]);
    return { posted: true, duplicate: false, entry: newEntry };
  },

  addInflow: (inflowData, officer) => {
    const inflows = portalService.getFinanceInflows();
    const refNo = (inflowData.referenceNo || '').trim() || `REF-${Date.now().toString().slice(-6)}`;
    const sourceKey = inflowData.sourceKey || `inflow_ref_${refNo.toLowerCase()}`;

    if (
      inflows.some((inf) => inf.referenceNo && inf.referenceNo.toLowerCase() === refNo.toLowerCase()) ||
      portalService.getFinancialLedger().some((e) => e.sourceKey === sourceKey)
    ) {
      throw new Error(`Duplicate ledger entry prevented: Reference "${refNo}" is already recorded.`);
    }

    const newInflow = {
      id: `inf_${Date.now()}`,
      eventId: inflowData.eventId || null,
      eventTitle: inflowData.eventTitle || 'General / Unassigned',
      category: inflowData.category,
      source: inflowData.source,
      amount: Number(inflowData.amount),
      recordedBy: officer.name,
      date: inflowData.date || new Date().toISOString().split('T')[0],
      paymentMethod: inflowData.paymentMethod || 'GCash',
      referenceNo: refNo,
      notes: inflowData.notes || ''
    };
    const updated = [newInflow, ...inflows];
    setStored(STORAGE_KEYS.FINANCE_INFLOWS, updated);

    portalService.postToLedger({
      sourceKey,
      type: 'credit',
      category: newInflow.category,
      title: newInflow.source,
      eventId: newInflow.eventId,
      eventTitle: newInflow.eventTitle,
      date: newInflow.date,
      amount: newInflow.amount,
      referenceNo: newInflow.referenceNo,
      approvedBy: officer.name,
      status: 'posted',
    });

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Recorded Cash Inflow',
      `Recorded PHP ${newInflow.amount.toLocaleString()} from "${newInflow.source}" (${newInflow.category}). Ref: ${newInflow.referenceNo}`,
      'finance'
    );

    return newInflow;
  },

  createDisbursementRequest: (requestData, requester) => {
    if (!hasPermission(requester, PERMISSIONS.REQUEST_DISBURSEMENT)) {
      throw new Error('You are not authorized to request disbursements.');
    }

    const disbursements = portalService.getDisbursements();
    const newDisbursement = {
      id: `disb_${Date.now()}`,
      eventId: requestData.eventId || null,
      eventTitle: requestData.eventTitle || 'General / Unassigned',
      title: requestData.title,
      category: requestData.category,
      amount: Number(requestData.amount),
      requestedById: requester.id || null,
      requestedBy: requester.name,
      requestDate: new Date().toISOString().split('T')[0],
      description: requestData.description,
      receiptUrl: requestData.receiptUrl || 'https://images.unsplash.com/photo-1554415707-9e4966779d71?w=400&auto=format&fit=crop&q=80',
      receiptName: requestData.receiptName || 'Official_Receipt.pdf',
      status: 'submitted',
      financeApprover: null,
      financeApprovedDate: null,
      executiveApprover: null,
      executiveSignedDate: null,
      disbursedDate: null,
      rejectionReason: null
    };

    const updated = [newDisbursement, ...disbursements];
    setStored(STORAGE_KEYS.DISBURSEMENTS, updated);

    portalService.addActivityLog(
      requester.name,
      requester.role,
      'Submitted Disbursement Request',
      `Created disbursement voucher for "${newDisbursement.title}" for PHP ${newDisbursement.amount.toLocaleString()}`,
      'finance'
    );

    return newDisbursement;
  },

  financeApproveDisbursement: (id, officer) => {
    const disbursements = portalService.getDisbursements();
    const target = disbursements.find(d => d.id === id);
    if (!target) throw new Error('Disbursement request not found');
    if (target.status !== 'submitted') {
      throw new Error('Voucher has already passed Finance Verification stage.');
    }

    const timestamp = formatNowTimestamp();
    target.status = 'finance_approved';
    target.financeApprover = officer.name;
    target.financeApprovedDate = timestamp;

    setStored(STORAGE_KEYS.DISBURSEMENTS, disbursements);

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Finance Verified Disbursement',
      `Finance verified disbursement "${target.title}" (PHP ${target.amount.toLocaleString()}). Forwarded for Executive sign-off.`,
      'finance'
    );

    return target;
  },

  executiveSignDisbursement: (id, officer) => {
    const disbursements = portalService.getDisbursements();
    const target = disbursements.find(d => d.id === id);
    if (!target) throw new Error('Disbursement request not found');
    if (target.status !== 'finance_approved') {
      throw new Error('Voucher must be verified by Finance before final Executive approval.');
    }

    const timestamp = formatNowTimestamp();
    target.status = 'executive_signed';
    target.executiveApprover = officer.name;
    target.executiveSignedDate = timestamp;

    setStored(STORAGE_KEYS.DISBURSEMENTS, disbursements);

    // Automatically post to Financial Ledger upon final approval (prevents duplicates)
    const ledgerResult = portalService.postToLedger({
      sourceKey: `disb_${target.id}`,
      type: 'debit',
      category: target.category,
      title: target.title,
      eventId: target.eventId || null,
      eventTitle: target.eventTitle || 'General / Unassigned',
      date: timestamp.split(' ')[0],
      amount: Number(target.amount),
      referenceNo: target.id.toUpperCase(),
      approvedBy: officer.name,
      status: 'executive_signed',
    });

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Executive Approved & Posted to Ledger',
      `Final approval granted for "${target.title}" (PHP ${target.amount.toLocaleString()}). ${ledgerResult.posted ? 'Automatically posted to Financial Ledger.' : 'Ledger entry already existed (duplicate prevented).'}`,
      'finance'
    );

    return target;
  },

  markDisbursed: (id, officer) => {
    const disbursements = portalService.getDisbursements();
    const target = disbursements.find(d => d.id === id);
    if (!target) throw new Error('Disbursement request not found');
    if (target.status === 'disbursed') {
      throw new Error('Funds for this voucher were already disbursed.');
    }

    const timestamp = formatNowTimestamp();
    target.status = 'disbursed';
    target.disbursedDate = timestamp;

    setStored(STORAGE_KEYS.DISBURSEMENTS, disbursements);

    // Ensure ledger entry exists & update status without duplicating
    const ledger = portalService.getFinancialLedger();
    const existingIdx = ledger.findIndex((e) => e.sourceKey === `disb_${target.id}`);
    if (existingIdx >= 0) {
      ledger[existingIdx].status = 'disbursed';
      setStored(STORAGE_KEYS.FINANCIAL_LEDGER, ledger);
    } else {
      portalService.postToLedger({
        sourceKey: `disb_${target.id}`,
        type: 'debit',
        category: target.category,
        title: target.title,
        eventId: target.eventId || null,
        eventTitle: target.eventTitle || 'General / Unassigned',
        date: timestamp.split(' ')[0],
        amount: Number(target.amount),
        referenceNo: target.id.toUpperCase(),
        approvedBy: target.executiveApprover || officer.name,
        status: 'disbursed',
      });
    }

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Disbursed Funds',
      `Funds released for "${target.title}" (PHP ${target.amount.toLocaleString()}) via treasury.`,
      'finance'
    );

    return target;
  },

  rejectDisbursement: (id, reason, officer) => {
    const disbursements = portalService.getDisbursements();
    const target = disbursements.find(d => d.id === id);
    if (!target) throw new Error('Disbursement request not found');

    target.status = 'rejected';
    target.rejectionReason = reason || 'Documentation incomplete or budget ceiling exceeded.';

    setStored(STORAGE_KEYS.DISBURSEMENTS, disbursements);

    portalService.addActivityLog(
      officer.name,
      officer.role,
      'Rejected Disbursement',
      `Disbursement "${target.title}" rejected by ${officer.name}. Reason: ${target.rejectionReason}`,
      'finance'
    );

    return target;
  },

  // --- EXPORT HELPERS (CSV & EXCEL) ---
  exportToCSV: (filename, rows) => {
    if (!rows || !rows.length) return;
    const separator = ',';
    const keys = Object.keys(rows[0]);
    const csvContent =
      '\uFEFF' +
      keys.join(separator) +
      '\n' +
      rows
        .map((row) =>
          keys
            .map((k) => {
              let cell = row[k] === null || row[k] === undefined ? '' : row[k];
              cell = typeof cell === 'object' ? JSON.stringify(cell) : String(cell);
              cell = cell.replace(/"/g, '""');
              if (cell.search(/("|,|\n)/g) >= 0) cell = `"${cell}"`;
              return cell;
            })
            .join(separator)
        )
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  exportToExcel: (filename, title, columns, rows) => {
    if (!rows || !rows.length) return;
    const esc = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const headerRow = columns.map((c) => `<th style="background:#1e40af;color:#fff;padding:6px 10px;">${esc(c.label)}</th>`).join('');
    const bodyRows = rows
      .map(
        (r) =>
          `<tr>${columns
            .map((c) => `<td style="border:1px solid #cbd5e1;padding:5px 8px;">${esc(r[c.key])}</td>`)
            .join('')}</tr>`
      )
      .join('');
    const html = `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"/></head><body><h3>${esc(title)}</h3><table border="1" cellspacing="0"><thead><tr>${headerRow}</tr></thead><tbody>${bodyRows}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.href = url;
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
};

// Initialize right away
portalService.init();
