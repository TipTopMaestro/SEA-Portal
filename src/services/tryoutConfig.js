export const TRYOUT_GAME_CONFIG = {
  Valorant: {
    startingPlayers: 5,
    roles: ['Duelist', 'Initiator', 'Controller', 'Sentinel', 'Flex'],
    criteria: [
      { key: 'mechanics', label: 'Mechanical Skill', weight: 15 },
      { key: 'aim', label: 'Aim', weight: 15 },
      { key: 'gameSense', label: 'Game Sense', weight: 15 },
      { key: 'utility', label: 'Utility Usage', weight: 15 },
      { key: 'communication', label: 'Communication', weight: 15 },
      { key: 'teamwork', label: 'Teamwork', weight: 15 },
      { key: 'roleProficiency', label: 'Role Proficiency', weight: 10 },
    ],
  },
  'Mobile Legends: Bang Bang': {
    startingPlayers: 5,
    roles: ['EXP Lane', 'Gold Lane', 'Mid Lane', 'Jungler', 'Roamer'],
    criteria: [
      { key: 'heroMastery', label: 'Hero Mastery', weight: 20 },
      { key: 'laning', label: 'Laning', weight: 15 },
      { key: 'rotation', label: 'Rotation', weight: 15 },
      { key: 'mapAwareness', label: 'Map Awareness', weight: 15 },
      { key: 'objectiveControl', label: 'Objective Control', weight: 20 },
      { key: 'teamwork', label: 'Teamwork', weight: 15 },
    ],
  },
  'League of Legends: PC': {
    startingPlayers: 5,
    roles: ['Top', 'Jungle', 'Mid', 'ADC', 'Support'],
    criteria: [
      { key: 'championMastery', label: 'Champion Mastery', weight: 20 },
      { key: 'laning', label: 'Laning', weight: 15 },
      { key: 'macro', label: 'Macro', weight: 20 },
      { key: 'micro', label: 'Micro', weight: 15 },
      { key: 'visionControl', label: 'Vision Control', weight: 15 },
      { key: 'teamwork', label: 'Teamwork', weight: 15 },
    ],
  },
  'Call of Duty: Mobile': {
    startingPlayers: 5,
    roles: ['Slayer', 'Objective', 'Anchor', 'Support', 'Flex'],
    criteria: [
      { key: 'aim', label: 'Aim', weight: 20 },
      { key: 'movement', label: 'Movement', weight: 15 },
      { key: 'positioning', label: 'Positioning', weight: 15 },
      { key: 'objectivePlay', label: 'Objective Play', weight: 20 },
      { key: 'mapAwareness', label: 'Map Awareness', weight: 15 },
      { key: 'communication', label: 'Communication', weight: 15 },
    ],
  },
  'Tekken 8': {
    startingPlayers: 1,
    roles: ['Character Specialist'],
    criteria: [
      { key: 'execution', label: 'Execution', weight: 20 },
      { key: 'matchupKnowledge', label: 'Matchup Knowledge', weight: 15 },
      { key: 'punishment', label: 'Punishment', weight: 15 },
      { key: 'defense', label: 'Defense', weight: 15 },
      { key: 'adaptability', label: 'Adaptability', weight: 15 },
      { key: 'matchPerformance', label: 'Match Performance', weight: 20 },
    ],
  },
};

export const TRYOUT_STATUSES = [
  'Submitted',
  'Under Review',
  'Qualified',
  'Scheduled',
  'Under Evaluation',
  'Shortlisted',
  'Selected',
  'Reserve',
  'Not Selected',
];

export const TRYOUT_DIVISIONS = ['Division 1 (Varsity)', 'Division 2 (Academy)'];
export const TOURNAMENT_FORMATS = [
  'Single Elimination',
  'Double Elimination',
  'Round Robin',
  'Best of 3',
  'Best of 5',
  'Custom',
];

const STATUS_ALIASES = {
  pending: 'Submitted',
  accepted: 'Selected',
  rejected: 'Not Selected',
};

export const normalizeTryoutStatus = (status) => {
  const value = status || 'Submitted';
  return STATUS_ALIASES[value.toLowerCase()] || value;
};

export const isActiveApplicationStatus = (status) =>
  !['Selected', 'Reserve', 'Not Selected'].includes(normalizeTryoutStatus(status));

export const getNextTryoutStatuses = (status) => {
  const normalized = normalizeTryoutStatus(status);
  const transitions = {
    Submitted: ['Under Review'],
    'Under Review': ['Qualified', 'Not Selected'],
    Qualified: ['Scheduled', 'Not Selected'],
    Scheduled: ['Under Evaluation', 'Not Selected'],
    'Under Evaluation': ['Shortlisted', 'Not Selected'],
    Shortlisted: ['Selected', 'Reserve', 'Not Selected'],
    Selected: [],
    Reserve: [],
    'Not Selected': [],
  };
  return transitions[normalized] || [];
};

export const calculateWeightedScore = (game, scores = {}) => {
  const criteria = TRYOUT_GAME_CONFIG[game]?.criteria || [];
  const totalWeight = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  if (!totalWeight) return 0;
  const score = criteria.reduce(
    (sum, criterion) => sum + Number(scores[criterion.key] || 0) * criterion.weight,
    0
  );
  return Number((score / totalWeight).toFixed(2));
};

export const getRosterSelectionKey = (entry) =>
  `${entry.applicationId}:${String(entry.memberName || '').trim().toLowerCase()}`;

export const validateRosterSelection = (roster, event) => {
  const starters = roster.starters || [];
  const substitutes = roster.substitutes || [];
  const entries = [...starters, ...substitutes];
  if (entries.some((entry) => !entry.applicationId)) {
    throw new Error('Choose an applicant for every assigned roster slot.');
  }
  if (new Set(entries.map(getRosterSelectionKey)).size !== entries.length) {
    throw new Error('A player cannot appear more than once in the same roster.');
  }
  if (starters.length !== Number(event.startingPlayers)) {
    throw new Error(`This roster requires exactly ${event.startingPlayers} starting player(s).`);
  }
  if (substitutes.length > Number(event.substituteSlots)) {
    throw new Error(`This roster allows up to ${event.substituteSlots} substitute(s).`);
  }
  const requiredRoles = TRYOUT_GAME_CONFIG[event.game]?.roles || [];
  const selectedRoles = starters.map((entry) => entry.role);
  if (new Set(selectedRoles).size !== selectedRoles.length) {
    throw new Error('Each starting player must have a unique role.');
  }
  if (
    starters.length >= requiredRoles.length &&
    requiredRoles.some((requiredRole) => !selectedRoles.includes(requiredRole))
  ) {
    throw new Error('Assign every required starting role before submitting this roster.');
  }
  if (
    event.game !== 'Tekken 8' &&
    (!roster.captainApplicationId || !starters.some((entry) =>
      entry.applicationId === roster.captainApplicationId &&
      String(entry.memberName || '').trim().toLowerCase() === String(roster.captainMemberName || '').trim().toLowerCase()
    ))
  ) {
    throw new Error('Select one of the starters as team captain.');
  }
  const allowedRoles = new Set(requiredRoles);
  if (entries.some((entry) =>
    !allowedRoles.has(entry.role) && !String(entry.role).startsWith('Additional slot')
  )) {
    throw new Error('Assign a valid game role to every starter and substitute.');
  }
};

export const getTryoutScore = (tryout) =>
  tryout?.scores?.weightedAverage ?? tryout?.scores?.average ?? null;

export const INITIAL_TRYOUT_EVENTS = [
  {
    id: 'tryout_event_val',
    title: 'Valorant Varsity Tryout',
    game: 'Valorant',
    division: 'Division 1 (Varsity)',
    format: 'Single Elimination',
    status: 'open',
    startsAt: '2026-12-15T17:00',
    applicationDeadline: '2026-12-12T23:59',
    startingPlayers: 5,
    substituteSlots: 2,
    eligibilityRequirements: 'Eligibility requirements are set by the assigned Game Manager.',
    stages: ['Screening', 'Tryout Session', 'Final Evaluation'],
    assignedEvaluatorIds: ['usr_gm_01'],
  },
  {
    id: 'tryout_event_mlbb',
    title: 'MLBB Varsity Tryout',
    game: 'Mobile Legends: Bang Bang',
    division: 'Division 1 (Varsity)',
    format: 'Best of 3',
    status: 'open',
    startsAt: '2026-12-15T17:00',
    applicationDeadline: '2026-12-12T23:59',
    startingPlayers: 5,
    substituteSlots: 2,
    eligibilityRequirements: 'Eligibility requirements are set by the assigned Game Manager.',
    stages: ['Screening', 'Tryout Session', 'Final Evaluation'],
    assignedEvaluatorIds: [],
  },
  {
    id: 'tryout_event_lol',
    title: 'League of Legends Varsity Tryout',
    game: 'League of Legends: PC',
    division: 'Division 1 (Varsity)',
    format: 'Round Robin',
    status: 'open',
    startsAt: '2026-12-16T17:00',
    applicationDeadline: '2026-12-12T23:59',
    startingPlayers: 5,
    substituteSlots: 2,
    eligibilityRequirements: 'Eligibility requirements are set by the assigned Game Manager.',
    stages: ['Screening', 'Tryout Session', 'Final Evaluation'],
    assignedEvaluatorIds: [],
  },
  {
    id: 'tryout_event_codm',
    title: 'CODM Varsity Tryout',
    game: 'Call of Duty: Mobile',
    division: 'Division 1 (Varsity)',
    format: 'Best of 5',
    status: 'open',
    startsAt: '2026-12-16T17:00',
    applicationDeadline: '2026-12-12T23:59',
    startingPlayers: 5,
    substituteSlots: 2,
    eligibilityRequirements: 'Eligibility requirements are set by the assigned Game Manager.',
    stages: ['Screening', 'Tryout Session', 'Final Evaluation'],
    assignedEvaluatorIds: ['usr_gm_01'],
  },
  {
    id: 'tryout_event_tekken',
    title: 'Tekken 8 Individual Tryout',
    game: 'Tekken 8',
    division: 'Division 1 (Varsity)',
    format: 'Double Elimination',
    status: 'open',
    startsAt: '2026-12-17T17:00',
    applicationDeadline: '2026-12-12T23:59',
    startingPlayers: 1,
    substituteSlots: 1,
    eligibilityRequirements: 'Eligibility requirements are set by the assigned Game Manager.',
    stages: ['Screening', 'Tryout Session', 'Final Evaluation'],
    assignedEvaluatorIds: [],
  },
];
