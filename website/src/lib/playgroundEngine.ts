import type {
  FinalResultsSummary,
  PlaygroundState,
  PoolWeights,
  RankedMatchResult,
  SimMatchRecord,
  SimMember,
  SimMovie,
  SimSwipeRecord,
  SimTxLogEntry,
  TerminalCommandResult,
} from '../types';

const BASE_CLOCK = 1763755200; // 2025-11-21T20:00:00Z deterministic epoch

export const SIM_MOVIES: SimMovie[] = [
  {
    id: 'mov-dune-part-two',
    title: 'Dune: Part Two',
    releaseYear: 2024,
    durationMinutes: 166,
    contentRating: 'PG-13',
    audienceRating: 9.0,
    criticRating: 9.2,
    genres: ['Sci-Fi', 'Adventure', 'Drama'],
    sourceFeed: 'recently_released',
    summary:
      'Paul Atreides unites with the Fremen across Arrakis while weighing prophecy against an interstellar war.',
    watched: false,
    posterGradient: ['#1f1308', '#7c3f12', '#d97706'],
  },
  {
    id: 'mov-past-lives',
    title: 'Past Lives',
    releaseYear: 2023,
    durationMinutes: 106,
    contentRating: 'PG-13',
    audienceRating: 8.6,
    criticRating: 9.5,
    genres: ['Drama', 'Romance'],
    sourceFeed: 'recently_added',
    summary:
      'Two childhood friends separated across continents reunite in New York for one decisive week examining fate and choice.',
    watched: false,
    posterGradient: ['#0c1829', '#1e3a5f', '#38bdf8'],
  },
  {
    id: 'mov-arrival',
    title: 'Arrival',
    releaseYear: 2016,
    durationMinutes: 116,
    contentRating: 'PG-13',
    audienceRating: 8.6,
    criticRating: 9.4,
    genres: ['Sci-Fi', 'Mystery', 'Drama'],
    sourceFeed: 'random',
    summary:
      'A linguist races to decipher an alien heptapod orthography before fractured superpowers launch a preemptive strike.',
    watched: true,
    posterGradient: ['#0b1315', '#1f3b3d', '#4fd1c5'],
  },
  {
    id: 'mov-anatomy-of-a-fall',
    title: 'Anatomy of a Fall',
    releaseYear: 2023,
    durationMinutes: 151,
    contentRating: 'R',
    audienceRating: 8.3,
    criticRating: 9.6,
    genres: ['Thriller', 'Crime', 'Drama'],
    sourceFeed: 'recently_added',
    summary:
      'A novelist stands trial after her husband dies outside their isolated Alpine chalet, with their blind son as sole witness.',
    watched: false,
    posterGradient: ['#121620', '#2b3548', '#94a3b8'],
  },
  {
    id: 'mov-spider-verse',
    title: 'Spider-Man: Across the Spider-Verse',
    releaseYear: 2023,
    durationMinutes: 140,
    contentRating: 'PG',
    audienceRating: 9.1,
    criticRating: 9.5,
    genres: ['Animation', 'Action', 'Sci-Fi'],
    sourceFeed: 'random',
    summary:
      'Miles Morales hurtles across the Multiverse and confronts an elite Spider-Society divided over how to protect canon fate.',
    watched: true,
    posterGradient: ['#1a0b1e', '#6b1d4f', '#f43f5e'],
  },
  {
    id: 'mov-the-holdovers',
    title: 'The Holdovers',
    releaseYear: 2023,
    durationMinutes: 133,
    contentRating: 'R',
    audienceRating: 8.5,
    criticRating: 9.7,
    genres: ['Comedy', 'Drama'],
    sourceFeed: 'recently_released',
    summary:
      'A curmudgeonly classics instructor, a grieving dining manager, and a stranded student form an unlikely snowbound bond in 1970.',
    watched: false,
    posterGradient: ['#1c140d', '#5c3a21', '#eab308'],
  },
  {
    id: 'mov-knives-out',
    title: 'Knives Out',
    releaseYear: 2019,
    durationMinutes: 130,
    contentRating: 'PG-13',
    audienceRating: 8.4,
    criticRating: 9.7,
    genres: ['Mystery', 'Comedy', 'Crime'],
    sourceFeed: 'random',
    summary:
      'Detective Benoit Blanc investigates the tangled heirs of a renowned crime novelist after an opulent birthday gathering turns fatal.',
    watched: false,
    posterGradient: ['#1a130b', '#4d3319', '#f59e0b'],
  },
  {
    id: 'mov-blade-runner-2049',
    title: 'Blade Runner 2049',
    releaseYear: 2017,
    durationMinutes: 164,
    contentRating: 'R',
    audienceRating: 8.8,
    criticRating: 8.8,
    genres: ['Sci-Fi', 'Neo-Noir', 'Mystery'],
    sourceFeed: 'bonus_suggestion',
    summary:
      'A new LAPD blade runner unearths a long-buried secret capable of fracturing what remains of synthetic and human society.',
    watched: false,
    posterGradient: ['#160d18', '#5b2a42', '#fb923c'],
  },
];

export const PLAYGROUND_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  badge: string;
}> = [
  {
    id: 'friday-household',
    label: 'Friday Household',
    description:
      '3 frozen eligible members (Alex, Sam, Maya) with default 25 / 25 / 50 weighted discovery mix and 1 lobby bonus pick.',
    badge: '3 Members · 25/25/50',
  },
  {
    id: 'date-night',
    label: 'Date Night (Unwatched)',
    description:
      '2 frozen eligible members (Jordan, Taylor) filtering strictly to unwatched library titles for fast two-person consensus.',
    badge: '2 Members · Unwatched',
  },
  {
    id: 'conflict-stress',
    label: 'RustyDB Conflict Retry',
    description:
      'Simulates concurrent MySQL-wire Serialization conflict retries with jittered backoff inside run_transaction on every 2nd swipe.',
    badge: 'Serializable Stress',
  },
  {
    id: 'final-vote',
    label: 'Final Vote & Tie-Break',
    description:
      'Completed session with 3 unanimous matches pre-recorded so you can test ranked final voting and rating/timestamp tie-breakers.',
    badge: '3 Matches · Completed',
  },
];

function formatClockTime(epochSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(epochSeconds));
  const hours = Math.floor((safeSeconds % 86400) / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

function createLogEntry(
  clock: number,
  seq: number,
  level: SimTxLogEntry['level'],
  message: string,
): SimTxLogEntry {
  return {
    id: `tx-${clock}-${seq}`,
    timestamp: formatClockTime(clock),
    level,
    message,
  };
}

function appendTxLogs(
  state: PlaygroundState,
  entries: Array<{ level: SimTxLogEntry['level']; message: string }>,
): PlaygroundState {
  if (entries.length === 0) {
    return state;
  }
  const nextClock = state.clock + 1;
  const baseSeq = state.txLog.length;
  const created = entries.map((entry, idx) =>
    createLogEntry(nextClock, baseSeq + idx + 1, entry.level, entry.message),
  );
  return {
    ...state,
    clock: nextClock,
    txLog: [...state.txLog, ...created],
  };
}

function deterministicBackoffMs(clock: number, retryCount: number): number {
  // Mirrors app/database/transaction.py: random.uniform(0.01, 0.04) * (attempt + 1) -> 10..40ms on attempt 1
  return 12 + ((clock * 7 + retryCount * 11) % 27);
}

export function normalizePoolWeights(weights: PoolWeights): {
  recentlyAdded: number;
  recentlyReleased: number;
  random: number;
} {
  const rawAdded = Number.isFinite(weights.recentlyAdded)
    ? Math.max(0, weights.recentlyAdded)
    : 0;
  const rawReleased = Number.isFinite(weights.recentlyReleased)
    ? Math.max(0, weights.recentlyReleased)
    : 0;
  const rawRandom = Number.isFinite(weights.random) ? Math.max(0, weights.random) : 0;

  const sum = rawAdded + rawReleased + rawRandom;
  if (sum <= 0) {
    return {
      recentlyAdded: 25,
      recentlyReleased: 25,
      random: 50,
    };
  }

  const exact = [
    { key: 'recentlyAdded' as const, value: (rawAdded / sum) * 100 },
    { key: 'recentlyReleased' as const, value: (rawReleased / sum) * 100 },
    { key: 'random' as const, value: (rawRandom / sum) * 100 },
  ];

  const normalized = {
    recentlyAdded: Math.floor(exact[0].value),
    recentlyReleased: Math.floor(exact[1].value),
    random: Math.floor(exact[2].value),
  };

  let remainder =
    100 - (normalized.recentlyAdded + normalized.recentlyReleased + normalized.random);

  const byFractionDesc = [...exact].sort(
    (left, right) =>
      right.value - Math.floor(right.value) - (left.value - Math.floor(left.value)),
  );

  for (const bucket of byFractionDesc) {
    if (remainder <= 0) {
      break;
    }
    normalized[bucket.key] += 1;
    remainder -= 1;
  }

  return normalized;
}

function buildHouseholdMembers(): SimMember[] {
  return [
    { id: 'alex', displayName: 'Alex', role: 'owner', isEligible: true },
    { id: 'sam', displayName: 'Sam', role: 'member', isEligible: true },
    { id: 'maya', displayName: 'Maya', role: 'member', isEligible: true },
  ];
}

export function createPlaygroundState(presetId = 'friday-household'): PlaygroundState {
  const poolCopy = SIM_MOVIES.map((movie) => ({
    ...movie,
    genres: [...movie.genres],
    posterGradient: [...movie.posterGradient] as [string, string, string],
  }));

  if (presetId === 'date-night') {
    const unwatchedPool = poolCopy.filter((movie) => !movie.watched);
    const members: SimMember[] = [
      { id: 'jordan', displayName: 'Jordan', role: 'owner', isEligible: true },
      { id: 'taylor', displayName: 'Taylor', role: 'member', isEligible: true },
    ];
    return {
      roomName: 'Date Night Screening',
      inviteCode: 'D8N4W7Q2',
      sessionId: 'sess-date-night-01',
      sessionStatus: 'active',
      activeMemberId: 'jordan',
      members,
      pool: unwatchedPool,
      weights: { recentlyAdded: 35, recentlyReleased: 35, random: 30 },
      swipes: [],
      matches: [],
      finishVotes: [],
      finalVotes: {},
      conflictMode: false,
      conflictRetriesCount: 0,
      txLog: [
        createLogEntry(
          BASE_CLOCK,
          1,
          'info',
          `Lobby launched: froze 2 eligible members (Jordan, Taylor) and ${unwatchedPool.length} unwatched candidate movies.`,
        ),
        createLogEntry(
          BASE_CLOCK,
          2,
          'tx',
          'RustyDB TLS :3307 ready (caching_sha2_password, ssl_verify_identity=True).',
        ),
      ],
      clock: BASE_CLOCK,
    };
  }

  if (presetId === 'conflict-stress') {
    const members = buildHouseholdMembers();
    return {
      roomName: 'Concurrency Stress Room',
      inviteCode: 'R9T3X6K8',
      sessionId: 'sess-conflict-stress-01',
      sessionStatus: 'active',
      activeMemberId: 'alex',
      members,
      pool: poolCopy,
      weights: { recentlyAdded: 25, recentlyReleased: 25, random: 50 },
      swipes: [],
      matches: [],
      finishVotes: [],
      finalVotes: {},
      conflictMode: true,
      conflictRetriesCount: 0,
      txLog: [
        createLogEntry(
          BASE_CLOCK,
          1,
          'warn',
          'Conflict simulation armed: every 2nd swipe triggers a RustyDB Serialization conflict retry inside run_transaction(retries=3).',
        ),
        createLogEntry(
          BASE_CLOCK,
          2,
          'tx',
          `Session frozen with 3 eligible members and ${poolCopy.length} movies.`,
        ),
      ],
      clock: BASE_CLOCK,
    };
  }

  if (presetId === 'final-vote') {
    const members = buildHouseholdMembers();
    const matchedMovies = [poolCopy[0], poolCopy[1], poolCopy[7]];
    const preSwipes: SimSwipeRecord[] = [];
    const preMatches: SimMatchRecord[] = [];
    let tick = BASE_CLOCK;

    for (const movie of matchedMovies) {
      for (const member of members) {
        tick += 1;
        preSwipes.push({
          id: `swipe-${member.id}-${movie.id}`,
          movieId: movie.id,
          participantId: member.id,
          decision: 'like',
          idempotencyKey: `idem-${member.id}-${movie.id}`,
          createdAt: tick,
        });
      }
      tick += 1;
      preMatches.push({
        id: `match-${movie.id}`,
        movieId: movie.id,
        matchedAt: tick,
        likedBy: members.map((member) => member.displayName),
      });
    }

    return {
      roomName: 'Friday Living Room',
      inviteCode: 'K7M4P9X2',
      sessionId: 'sess-final-vote-01',
      sessionStatus: 'completed',
      activeMemberId: 'alex',
      members,
      pool: poolCopy,
      weights: { recentlyAdded: 25, recentlyReleased: 25, random: 50 },
      swipes: preSwipes,
      matches: preMatches,
      finishVotes: members.map((member) => member.id),
      finalVotes: {},
      conflictMode: false,
      conflictRetriesCount: 0,
      txLog: [
        createLogEntry(
          tick,
          1,
          'match',
          'Session completed with 3 unanimous group matches: Dune: Part Two, Past Lives, and Blade Runner 2049.',
        ),
        createLogEntry(
          tick,
          2,
          'info',
          'Final voting open: cast votes for all 3 eligible members to declare tonight’s winner or inspect rating tie-breakers.',
        ),
      ],
      clock: tick,
    };
  }

  // Default: 'friday-household'
  const members = buildHouseholdMembers();
  return {
    roomName: 'Friday Living Room',
    inviteCode: 'K7M4P9X2',
    sessionId: 'sess-friday-01',
    sessionStatus: 'active',
    activeMemberId: 'alex',
    members,
    pool: poolCopy,
    weights: { recentlyAdded: 25, recentlyReleased: 25, random: 50 },
    swipes: [],
    matches: [],
    finishVotes: [],
    finalVotes: {},
    conflictMode: false,
    conflictRetriesCount: 0,
    txLog: [
      createLogEntry(
        BASE_CLOCK,
        1,
        'info',
        `Lobby started: froze 3 eligible members (Alex, Sam, Maya) and ${poolCopy.length} movies (25/25/50 mix + 1 bonus pick).`,
      ),
      createLogEntry(
        BASE_CLOCK,
        2,
        'tx',
        'Connected to RustyDB MySQL wire :3307 over verified TLS (autocommit=True outside BEGIN/COMMIT).',
      ),
    ],
    clock: BASE_CLOCK,
  };
}

export function getNextMovieForMember(
  state: PlaygroundState,
  memberId: string,
): SimMovie | null {
  if (state.sessionStatus !== 'active') {
    return null;
  }
  const member = state.members.find((candidate) => candidate.id === memberId);
  if (!member || !member.isEligible) {
    return null;
  }

  const swipedIds = new Set(
    state.swipes
      .filter((swipe) => swipe.participantId === memberId)
      .map((swipe) => swipe.movieId),
  );

  return state.pool.find((movie) => !swipedIds.has(movie.id)) ?? null;
}

export function getMovieVoteCounts(
  state: PlaygroundState,
  movieId: string,
): { likes: number; skips: number; eligibleCount: number; matched: boolean } {
  const eligibleIds = new Set(
    state.members.filter((member) => member.isEligible).map((member) => member.id),
  );
  const eligibleCount = eligibleIds.size;

  let likes = 0;
  let skips = 0;

  for (const swipe of state.swipes) {
    if (swipe.movieId !== movieId || !eligibleIds.has(swipe.participantId)) {
      continue;
    }
    if (swipe.decision === 'like') {
      likes += 1;
    } else if (swipe.decision === 'skip') {
      skips += 1;
    }
  }

  const matched = state.matches.some((match) => match.movieId === movieId);

  return {
    likes,
    skips,
    eligibleCount,
    matched,
  };
}

export function recordSwipe(
  state: PlaygroundState,
  memberId: string,
  movieId: string,
  decision: 'like' | 'skip',
  idempotencyKey?: string,
): {
  state: PlaygroundState;
  matched: boolean;
  conflictRetried: boolean;
  duplicateRejected: boolean;
  match?: SimMatchRecord;
} {
  if (state.sessionStatus !== 'active') {
    return {
      state: appendTxLogs(state, [
        {
          level: 'warn',
          message: '404 NotFoundError: Active session not found (session is completed).',
        },
      ]),
      matched: false,
      conflictRetried: false,
      duplicateRejected: false,
    };
  }

  const member = state.members.find((candidate) => candidate.id === memberId);
  if (!member || !member.isEligible) {
    return {
      state: appendTxLogs(state, [
        {
          level: 'warn',
          message: `403 AuthorizationError: Participant '${memberId}' is not in frozen eligible session_members.`,
        },
      ]),
      matched: false,
      conflictRetried: false,
      duplicateRejected: false,
    };
  }

  const movie = state.pool.find((candidate) => candidate.id === movieId);
  if (!movie) {
    return {
      state: appendTxLogs(state, [
        {
          level: 'warn',
          message: `403 AuthorizationError: Movie '${movieId}' is not in frozen session_movies.`,
        },
      ]),
      matched: false,
      conflictRetried: false,
      duplicateRejected: false,
    };
  }

  const alreadySwipedMovie = state.swipes.some(
    (swipe) => swipe.participantId === memberId && swipe.movieId === movieId,
  );
  const trimmedKey = idempotencyKey?.trim();
  const reusedIdempotencyKey = Boolean(
    trimmedKey && state.swipes.some((swipe) => swipe.idempotencyKey === trimmedKey),
  );

  if (alreadySwipedMovie || reusedIdempotencyKey) {
    const reason = reusedIdempotencyKey
      ? `duplicate idempotency_key '${trimmedKey}'`
      : `${member.displayName} already swiped '${movie.title}'`;
    return {
      state: appendTxLogs(state, [
        {
          level: 'warn',
          message: `409 ConflictError: Rejected swipe (${reason}).`,
        },
      ]),
      matched: false,
      conflictRetried: false,
      duplicateRejected: true,
    };
  }

  const nextClock = state.clock + 1;
  const resolvedKey =
    trimmedKey && trimmedKey.length > 0
      ? trimmedKey
      : `idem-${member.id}-${movie.id}-${nextClock}`;

  const conflictRetried = state.conflictMode && (state.swipes.length + 1) % 2 === 0;
  const nextConflictRetriesCount = conflictRetried
    ? state.conflictRetriesCount + 1
    : state.conflictRetriesCount;

  const logDrafts: Array<{ level: SimTxLogEntry['level']; message: string }> = [];

  if (conflictRetried) {
    const backoffMs = deterministicBackoffMs(nextClock, nextConflictRetriesCount);
    logDrafts.push({ level: 'tx', message: 'BEGIN' });
    logDrafts.push({
      level: 'warn',
      message: `RustyDB TransactionConflict: Serialization conflict on swipes — ROLLBACK; run_transaction retry 2/3 after ${backoffMs}ms jittered backoff`,
    });
  }

  logDrafts.push({ level: 'tx', message: 'BEGIN' });
  logDrafts.push({
    level: 'tx',
    message: `INSERT INTO swipes (participant='${member.displayName}', movie='${movie.title}', decision='${decision}')`,
  });

  const newSwipe: SimSwipeRecord = {
    id: `swipe-${nextClock}-${state.swipes.length + 1}`,
    movieId: movie.id,
    participantId: member.id,
    decision,
    idempotencyKey: resolvedKey,
    createdAt: nextClock,
  };

  const nextSwipes = [...state.swipes, newSwipe];
  const eligibleMembers = state.members.filter((candidate) => candidate.isEligible);
  const eligibleIds = new Set(eligibleMembers.map((candidate) => candidate.id));
  const eligibleCount = eligibleMembers.length;

  let likes = 0;
  let skips = 0;
  for (const swipe of nextSwipes) {
    if (swipe.movieId !== movie.id || !eligibleIds.has(swipe.participantId)) {
      continue;
    }
    if (swipe.decision === 'like') {
      likes += 1;
    } else {
      skips += 1;
    }
  }

  logDrafts.push({
    level: 'tx',
    message: `SELECT consensus('${movie.title}'): likes=${likes}/${eligibleCount}, skips=${skips}`,
  });

  let createdMatch: SimMatchRecord | undefined;
  let nextMatches = state.matches;

  if (
    decision === 'like' &&
    eligibleCount > 0 &&
    likes === eligibleCount &&
    skips === 0 &&
    !state.matches.some((existing) => existing.movieId === movie.id)
  ) {
    createdMatch = {
      id: `match-${movie.id}`,
      movieId: movie.id,
      matchedAt: nextClock,
      likedBy: eligibleMembers.map((candidate) => candidate.displayName),
    };
    nextMatches = [...state.matches, createdMatch];
    logDrafts.push({
      level: 'tx',
      message: `INSERT INTO matches (movie='${movie.title}', status='active') + ${eligibleCount} match_members`,
    });
    logDrafts.push({
      level: 'match',
      message: `UNANIMOUS MATCH: "${movie.title}" (${movie.releaseYear}) liked by ${createdMatch.likedBy.join(', ')}!`,
    });
  }

  const eligibleSwipeTotal = nextSwipes.filter((swipe) =>
    eligibleIds.has(swipe.participantId),
  ).length;
  const exhaustedAllCards =
    state.pool.length > 0 &&
    eligibleCount > 0 &&
    eligibleSwipeTotal >= state.pool.length * eligibleCount;

  const nextStatus: PlaygroundState['sessionStatus'] = exhaustedAllCards
    ? 'completed'
    : state.sessionStatus;

  if (exhaustedAllCards) {
    logDrafts.push({
      level: 'tx',
      message: `UPDATE selection_sessions SET status='completed' (all ${state.pool.length * eligibleCount} pool decisions recorded)`,
    });
  }

  logDrafts.push({ level: 'tx', message: 'COMMIT' });

  const baseSeq = state.txLog.length;
  const appendedLogs = logDrafts.map((entry, idx) =>
    createLogEntry(nextClock, baseSeq + idx + 1, entry.level, entry.message),
  );

  const updatedState: PlaygroundState = {
    ...state,
    sessionStatus: nextStatus,
    swipes: nextSwipes,
    matches: nextMatches,
    conflictRetriesCount: nextConflictRetriesCount,
    txLog: [...state.txLog, ...appendedLogs],
    clock: nextClock,
  };

  return {
    state: updatedState,
    matched: Boolean(createdMatch),
    conflictRetried,
    duplicateRejected: false,
    ...(createdMatch ? { match: createdMatch } : {}),
  };
}

export function undoLastSwipe(
  state: PlaygroundState,
  memberId: string,
): { state: PlaygroundState; undone: SimSwipeRecord | null; error?: string } {
  if (state.sessionStatus !== 'active') {
    const error = 'Cannot undo a swipe after the session has completed.';
    return {
      state: appendTxLogs(state, [{ level: 'warn', message: `403 AuthorizationError: ${error}` }]),
      undone: null,
      error,
    };
  }

  const member = state.members.find((candidate) => candidate.id === memberId);
  if (!member || !member.isEligible) {
    const error = 'You are not eligible for this active session.';
    return {
      state: appendTxLogs(state, [{ level: 'warn', message: `403 AuthorizationError: ${error}` }]),
      undone: null,
      error,
    };
  }

  let latestIndex = -1;
  for (let idx = state.swipes.length - 1; idx >= 0; idx -= 1) {
    if (state.swipes[idx].participantId === memberId) {
      latestIndex = idx;
      break;
    }
  }

  if (latestIndex === -1) {
    const error = 'There is no swipe to undo.';
    return {
      state: appendTxLogs(state, [
        { level: 'warn', message: `404 NotFoundError: ${error} (${member.displayName})` },
      ]),
      undone: null,
      error,
    };
  }

  const latestSwipe = state.swipes[latestIndex];
  const isConfirmedMatch = state.matches.some(
    (match) => match.movieId === latestSwipe.movieId,
  );

  if (isConfirmedMatch) {
    const error = 'Cannot undo a swipe that already produced a confirmed match.';
    return {
      state: appendTxLogs(state, [
        { level: 'warn', message: `409 ConflictError: ${error}` },
      ]),
      undone: null,
      error,
    };
  }

  const movieTitle =
    state.pool.find((movie) => movie.id === latestSwipe.movieId)?.title ??
    latestSwipe.movieId;
  const remainingSwipes = state.swipes.filter((_, idx) => idx !== latestIndex);
  const nextState = appendTxLogs(
    {
      ...state,
      swipes: remainingSwipes,
    },
    [
      { level: 'tx', message: 'BEGIN' },
      {
        level: 'tx',
        message: `DELETE FROM swipes WHERE id='${latestSwipe.id}' (${member.displayName} ${latestSwipe.decision} on '${movieTitle}')`,
      },
      {
        level: 'tx',
        message: `UPDATE session_member_state SET current_movie_id='${latestSwipe.movieId}'`,
      },
      { level: 'tx', message: 'COMMIT' },
    ],
  );

  return {
    state: nextState,
    undone: latestSwipe,
  };
}

export function simulatePeersSwipe(
  state: PlaygroundState,
  movieId: string,
  agreeRatio = 1,
): PlaygroundState {
  if (state.sessionStatus !== 'active') {
    return state;
  }

  const clampedRatio = Math.max(0, Math.min(1, agreeRatio));
  const unswipedPeers = state.members.filter(
    (member) =>
      member.isEligible &&
      member.id !== state.activeMemberId &&
      !state.swipes.some(
        (swipe) => swipe.participantId === member.id && swipe.movieId === movieId,
      ),
  );

  if (unswipedPeers.length === 0) {
    return state;
  }

  const likeQuota = Math.round(unswipedPeers.length * clampedRatio);
  let nextState = state;

  unswipedPeers.forEach((peer, index) => {
    if (nextState.sessionStatus !== 'active') {
      return;
    }
    const decision: 'like' | 'skip' = index < likeQuota ? 'like' : 'skip';
    const outcome = recordSwipe(nextState, peer.id, movieId, decision);
    nextState = outcome.state;
  });

  return nextState;
}

export function castFinishVote(
  state: PlaygroundState,
  memberId: string,
): { state: PlaygroundState; completed: boolean } {
  if (state.sessionStatus !== 'active') {
    return { state, completed: true };
  }

  const member = state.members.find((candidate) => candidate.id === memberId);
  if (!member || !member.isEligible) {
    return {
      state: appendTxLogs(state, [
        {
          level: 'warn',
          message: `403 AuthorizationError: '${memberId}' is not eligible to vote to finish.`,
        },
      ]),
      completed: false,
    };
  }

  const alreadyVoted = state.finishVotes.includes(memberId);
  const nextFinishVotes = alreadyVoted
    ? state.finishVotes
    : [...state.finishVotes, memberId];

  const eligibleIds = state.members
    .filter((candidate) => candidate.isEligible)
    .map((candidate) => candidate.id);

  const validVoteCount = eligibleIds.filter((id) => nextFinishVotes.includes(id)).length;
  const completed =
    eligibleIds.length > 0 && eligibleIds.every((id) => nextFinishVotes.includes(id));

  const logs: Array<{ level: SimTxLogEntry['level']; message: string }> = [
    { level: 'tx', message: 'BEGIN' },
    {
      level: 'tx',
      message: alreadyVoted
        ? `SELECT session_finish_votes: ${member.displayName} already voted (${validVoteCount}/${eligibleIds.length})`
        : `INSERT INTO session_finish_votes (participant='${member.displayName}') — ${validVoteCount}/${eligibleIds.length} ready to finish`,
    },
  ];

  if (completed) {
    logs.push({
      level: 'info',
      message:
        "UPDATE selection_sessions SET status='completed' (all eligible members voted to finish).",
    });
  }
  logs.push({ level: 'tx', message: 'COMMIT' });

  const nextState = appendTxLogs(
    {
      ...state,
      finishVotes: nextFinishVotes,
      sessionStatus: completed ? 'completed' : state.sessionStatus,
    },
    logs,
  );

  return {
    state: nextState,
    completed,
  };
}

export function finishSessionAsOwner(state: PlaygroundState): PlaygroundState {
  if (state.sessionStatus === 'completed') {
    return state;
  }

  const owner = state.members.find((member) => member.role === 'owner');
  const ownerName = owner ? owner.displayName : 'Owner';

  return appendTxLogs(
    {
      ...state,
      sessionStatus: 'completed',
    },
    [
      { level: 'tx', message: 'BEGIN' },
      {
        level: 'info',
        message: `UPDATE selection_sessions SET status='completed' (finished immediately by room owner ${ownerName}).`,
      },
      { level: 'tx', message: 'COMMIT' },
    ],
  );
}

export function castFinalVote(
  state: PlaygroundState,
  memberId: string,
  matchId: string,
): PlaygroundState {
  if (state.sessionStatus !== 'completed') {
    return appendTxLogs(state, [
      {
        level: 'warn',
        message:
          '403 AuthorizationError: Final voting is available only after the session is completed.',
      },
    ]);
  }

  const member = state.members.find((candidate) => candidate.id === memberId);
  if (!member || !member.isEligible) {
    return appendTxLogs(state, [
      {
        level: 'warn',
        message: `403 AuthorizationError: '${memberId}' is not an eligible session member.`,
      },
    ]);
  }

  const targetMatch = state.matches.find(
    (match) => match.id === matchId || match.movieId === matchId,
  );
  if (!targetMatch) {
    return appendTxLogs(state, [
      {
        level: 'warn',
        message: `404 NotFoundError: Match '${matchId}' is not part of this session.`,
      },
    ]);
  }

  const movieTitle =
    state.pool.find((movie) => movie.id === targetMatch.movieId)?.title ??
    SIM_MOVIES.find((movie) => movie.id === targetMatch.movieId)?.title ??
    targetMatch.movieId;

  const hadExistingVote = Object.prototype.hasOwnProperty.call(
    state.finalVotes,
    memberId,
  );

  return appendTxLogs(
    {
      ...state,
      finalVotes: {
        ...state.finalVotes,
        [memberId]: targetMatch.id,
      },
    },
    [
      { level: 'tx', message: 'BEGIN' },
      {
        level: 'tx',
        message: hadExistingVote
          ? `UPDATE session_final_votes SET match_id='${targetMatch.id}' WHERE participant='${member.displayName}' ('${movieTitle}')`
          : `INSERT INTO session_final_votes (participant='${member.displayName}', match='${movieTitle}')`,
      },
      { level: 'tx', message: 'COMMIT' },
    ],
  );
}

export function computeFinalResults(state: PlaygroundState): FinalResultsSummary {
  const eligibleMembersList = state.members.filter((member) => member.isEligible);
  const eligibleMembers = eligibleMembersList.length;
  const matchIds = new Set(state.matches.map((match) => match.id));

  let votesCast = 0;
  for (const member of eligibleMembersList) {
    const votedMatchId = state.finalVotes[member.id];
    if (votedMatchId && matchIds.has(votedMatchId)) {
      votesCast += 1;
    }
  }

  const ranked: RankedMatchResult[] = state.matches.map((match) => {
    const movie =
      state.pool.find((candidate) => candidate.id === match.movieId) ??
      SIM_MOVIES.find((candidate) => candidate.id === match.movieId) ??
      SIM_MOVIES[0];

    const voters = eligibleMembersList
      .filter((member) => state.finalVotes[member.id] === match.id)
      .map((member) => member.displayName);

    return {
      match,
      movie,
      voteCount: voters.length,
      voters,
    };
  });

  // Exact Matcharr ranking from app/matching/services.py:
  // 1. voteCount DESC, 2. audienceRating DESC, 3. criticRating DESC, 4. matchedAt ASC
  ranked.sort((left, right) => {
    if (right.voteCount !== left.voteCount) {
      return right.voteCount - left.voteCount;
    }
    if (right.movie.audienceRating !== left.movie.audienceRating) {
      return right.movie.audienceRating - left.movie.audienceRating;
    }
    if (right.movie.criticRating !== left.movie.criticRating) {
      return right.movie.criticRating - left.movie.criticRating;
    }
    return left.match.matchedAt - right.match.matchedAt;
  });

  if (ranked.length === 0) {
    return {
      ranked,
      votesCast,
      eligibleMembers,
      winner: null,
      isTied: false,
    };
  }

  const topVotes = ranked[0].voteCount;
  const isTied =
    topVotes > 0 && ranked.length > 1 && ranked[1].voteCount === topVotes;

  const winner =
    eligibleMembers > 0 && votesCast >= eligibleMembers && topVotes > 0 && !isTied
      ? ranked[0]
      : null;

  return {
    ranked,
    votesCast,
    eligibleMembers,
    winner,
    isTied,
  };
}

export function updatePoolWeights(
  state: PlaygroundState,
  weights: PoolWeights,
): PlaygroundState {
  const normalized = normalizePoolWeights(weights);
  return appendTxLogs(
    {
      ...state,
      weights: normalized,
    },
    [
      {
        level: 'info',
        message: `Normalized movie mix to ${normalized.recentlyAdded}% recently added / ${normalized.recentlyReleased}% recently released / ${normalized.random}% random (active session pool stays frozen).`,
      },
    ],
  );
}

function resolveTargetMovieForPeers(state: PlaygroundState): SimMovie | null {
  const hasUnswipedPeer = (movieId: string) =>
    state.members.some(
      (member) =>
        member.isEligible &&
        member.id !== state.activeMemberId &&
        !state.swipes.some(
          (swipe) => swipe.participantId === member.id && swipe.movieId === movieId,
        ),
    );

  // If the active member just swiped a movie that peers haven't swiped yet, settle that card first.
  for (let idx = state.swipes.length - 1; idx >= 0; idx -= 1) {
    const swipe = state.swipes[idx];
    if (swipe.participantId === state.activeMemberId) {
      if (hasUnswipedPeer(swipe.movieId)) {
        return state.pool.find((movie) => movie.id === swipe.movieId) ?? null;
      }
      break;
    }
  }

  const activeCurrent = getNextMovieForMember(state, state.activeMemberId);
  if (activeCurrent && hasUnswipedPeer(activeCurrent.id)) {
    return activeCurrent;
  }

  return state.pool.find((movie) => hasUnswipedPeer(movie.id)) ?? null;
}

function inferPresetFromState(state: PlaygroundState): string {
  if (state.conflictMode) {
    return 'conflict-stress';
  }
  if (state.sessionId.includes('date-night')) {
    return 'date-night';
  }
  if (state.sessionId.includes('final-vote')) {
    return 'final-vote';
  }
  return 'friday-household';
}

export function runTerminalCommand(
  state: PlaygroundState,
  rawInput: string,
): TerminalCommandResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { state, output: [], tone: 'default' };
  }

  const lower = trimmed.toLowerCase();
  const activeMember =
    state.members.find((member) => member.id === state.activeMemberId) ??
    state.members[0];

  if (lower === 'help') {
    return {
      state,
      tone: 'default',
      output: [
        'Matcharr Interactive Engine Commands:',
        '  status                Inspect room, frozen members, progress & matches',
        '  pool                  List candidate movie pool, weights & vote counts',
        '  like | skip           Record swipe for active member inside RustyDB tx',
        '  undo                  Undo active member’s latest non-matching swipe',
        '  peers like | skip     Simulate remaining eligible peers swiping current title',
        '  member <name>         Switch active participant (e.g. member sam)',
        '  finish-vote           Cast early-completion vote for active member',
        '  finish                Complete active session immediately as room owner',
        '  vote <1|2|3|title>    Cast ranked final vote in a completed session',
        '  health                Query GET /health readiness & media sync payload',
        '  flask db-migrate      Verify RustyDB SQL migrations (001..003, 17 tables)',
        '  flask media-sync      Simulate locked Plex/Jellyfin library metadata sync',
        '  preset <id>           Load preset (friday-household, date-night, conflict-stress, final-vote)',
        '  reset | clear         Reset active preset state or clear transaction log',
      ],
    };
  }

  if (lower === 'clear') {
    return {
      state: {
        ...state,
        txLog: [],
      },
      output: [],
      tone: 'default',
    };
  }

  if (lower === 'reset') {
    const presetId = inferPresetFromState(state);
    const fresh = createPlaygroundState(presetId);
    return {
      state: fresh,
      tone: 'default',
      output: [
        `Reset room "${fresh.roomName}" (${fresh.inviteCode}) using preset '${presetId}'.`,
      ],
    };
  }

  if (lower.startsWith('preset ')) {
    const requestedId = trimmed.slice('preset '.length).trim().toLowerCase();
    const preset = PLAYGROUND_PRESETS.find((item) => item.id === requestedId);
    if (!preset) {
      return {
        state,
        tone: 'warn',
        output: [
          `Unknown preset '${requestedId}'. Available presets: ${PLAYGROUND_PRESETS.map((p) => p.id).join(', ')}`,
        ],
      };
    }
    const nextState = createPlaygroundState(preset.id);
    return {
      state: nextState,
      tone: nextState.sessionStatus === 'completed' ? 'match' : 'default',
      output: [
        `Loaded preset '${preset.id}' (${preset.label}) — Room "${nextState.roomName}" [${nextState.inviteCode}], status=${nextState.sessionStatus}.`,
      ],
    };
  }

  if (lower === 'status') {
    const eligible = state.members.filter((member) => member.isEligible);
    const progressSummary = eligible
      .map((member) => {
        const count = state.swipes.filter(
          (swipe) => swipe.participantId === member.id,
        ).length;
        const marker = member.id === activeMember.id ? '*' : '';
        return `${marker}${member.displayName}(${count}/${state.pool.length})`;
      })
      .join(' · ');

    const nextCard = getNextMovieForMember(state, activeMember.id);
    const lines = [
      `Room: ${state.roomName} [invite=${state.inviteCode}] · Session: ${state.sessionId} (${state.sessionStatus.toUpperCase()})`,
      `Active member: ${activeMember.displayName} (${activeMember.role}) · Progress: ${progressSummary}`,
      `Matches: ${state.matches.length} · Finish votes: ${state.finishVotes.length}/${eligible.length} · Conflict retries: ${state.conflictRetriesCount}`,
    ];

    if (state.sessionStatus === 'active') {
      lines.push(
        nextCard
          ? `Next card for ${activeMember.displayName}: "${nextCard.title}" (${nextCard.releaseYear}, ${nextCard.contentRating}, ★ ${nextCard.audienceRating.toFixed(1)})`
          : `${activeMember.displayName} has decided on every card in the frozen pool.`,
      );
    } else {
      const results = computeFinalResults(state);
      lines.push(
        results.winner
          ? `Final Winner: "${results.winner.movie.title}" (${results.winner.voteCount}/${results.eligibleMembers} final votes)`
          : `Final Voting: ${results.votesCast}/${results.eligibleMembers} votes cast${results.isTied ? ' (TIED at top — break tie with vote <#>)' : ''}`,
      );
    }

    return {
      state,
      output: lines,
      tone: 'default',
    };
  }

  if (lower === 'pool') {
    const lines = [
      `Frozen Pool (${state.pool.length} titles · normalized mix ${state.weights.recentlyAdded}/${state.weights.recentlyReleased}/${state.weights.random}):`,
      ...state.pool.map((movie, idx) => {
        const counts = getMovieVoteCounts(state, movie.id);
        const tag = counts.matched
          ? ' [MATCHED]'
          : counts.skips > 0
            ? ` [${counts.likes}L/${counts.skips}S]`
            : ` [${counts.likes}/${counts.eligibleCount} likes]`;
        return `  ${idx + 1}. ${movie.title} (${movie.releaseYear}) · ${movie.sourceFeed} · ★ ${movie.audienceRating.toFixed(1)}${tag}`;
      }),
    ];
    return {
      state,
      output: lines,
      tone: 'default',
    };
  }

  if (lower === 'like' || lower === 'skip') {
    const decision = lower as 'like' | 'skip';
    const currentMovie = getNextMovieForMember(state, activeMember.id);
    if (!currentMovie) {
      return {
        state,
        tone: 'warn',
        output: [
          state.sessionStatus !== 'active'
            ? 'Session is already completed. Use `vote <1|2|3>` for final voting or `reset` to start fresh.'
            : `${activeMember.displayName} has no remaining unswiped cards in this session.`,
        ],
      };
    }

    const result = recordSwipe(state, activeMember.id, currentMovie.id, decision);
    const counts = getMovieVoteCounts(result.state, currentMovie.id);
    const lines: string[] = [];

    if (result.conflictRetried) {
      lines.push(
        'RustyDB Serialization conflict caught by run_transaction -> rolled back & committed cleanly on retry 2/3.',
      );
    }
    lines.push(
      `${activeMember.displayName} swiped ${decision.toUpperCase()} on "${currentMovie.title}" (${counts.likes}/${counts.eligibleCount} likes, ${counts.skips} skips).`,
    );
    if (result.matched) {
      lines.push(
        `UNANIMOUS MATCH RECORDED: "${currentMovie.title}" (${currentMovie.releaseYear})!`,
      );
    }
    if (result.state.sessionStatus === 'completed' && state.sessionStatus === 'active') {
      lines.push(
        'All frozen pool decisions recorded — session automatically transitioned to COMPLETED.',
      );
    }

    return {
      state: result.state,
      output: lines,
      tone: result.matched ? 'match' : result.conflictRetried ? 'warn' : 'default',
    };
  }

  if (lower === 'undo') {
    const undoneResult = undoLastSwipe(state, activeMember.id);
    if (!undoneResult.undone) {
      return {
        state: undoneResult.state,
        tone: 'warn',
        output: [undoneResult.error ?? 'Unable to undo last swipe.'],
      };
    }
    const movieTitle =
      state.pool.find((movie) => movie.id === undoneResult.undone?.movieId)?.title ??
      undoneResult.undone.movieId;
    return {
      state: undoneResult.state,
      tone: 'default',
      output: [
        `Undid ${activeMember.displayName}'s '${undoneResult.undone.decision}' swipe on "${movieTitle}" and restored current_movie_id.`,
      ],
    };
  }

  if (lower === 'peers like' || lower === 'peers skip') {
    if (state.sessionStatus !== 'active') {
      return {
        state,
        tone: 'warn',
        output: ['Session is already completed; peers cannot swipe further.'],
      };
    }
    const targetMovie = resolveTargetMovieForPeers(state);
    if (!targetMovie) {
      return {
        state,
        tone: 'warn',
        output: ['All eligible peers have already swiped every available movie.'],
      };
    }
    const agreeRatio = lower === 'peers like' ? 1 : 0;
    const beforeMatches = state.matches.length;
    const nextState = simulatePeersSwipe(state, targetMovie.id, agreeRatio);
    const createdMatch = nextState.matches.length > beforeMatches;
    const counts = getMovieVoteCounts(nextState, targetMovie.id);

    const lines = [
      `Peers swiped ${agreeRatio === 1 ? 'LIKE' : 'SKIP'} on "${targetMovie.title}" -> ${counts.likes}/${counts.eligibleCount} likes, ${counts.skips} skips.`,
    ];
    if (createdMatch) {
      lines.push(`UNANIMOUS MATCH RECORDED: "${targetMovie.title}"!`);
    }
    return {
      state: nextState,
      output: lines,
      tone: createdMatch ? 'match' : 'default',
    };
  }

  if (lower.startsWith('member ')) {
    const query = trimmed.slice('member '.length).trim().toLowerCase();
    const target = state.members.find(
      (member) =>
        member.id.toLowerCase() === query ||
        member.displayName.toLowerCase() === query,
    );
    if (!target) {
      return {
        state,
        tone: 'warn',
        output: [
          `Member '${query}' not found. Active room members: ${state.members.map((m) => m.displayName).join(', ')}`,
        ],
      };
    }
    const switched: PlaygroundState = {
      ...state,
      activeMemberId: target.id,
    };
    const nextCard = getNextMovieForMember(switched, target.id);
    return {
      state: switched,
      tone: 'default',
      output: [
        `Switched active participant cookie context to ${target.displayName} (${target.role}).` +
          (nextCard ? ` Next card: "${nextCard.title}".` : ''),
      ],
    };
  }

  if (lower === 'finish-vote') {
    const outcome = castFinishVote(state, activeMember.id);
    const eligibleTotal = outcome.state.members.filter((m) => m.isEligible).length;
    return {
      state: outcome.state,
      tone: outcome.completed ? 'match' : 'default',
      output: [
        outcome.completed
          ? `${activeMember.displayName} cast final finish vote (${outcome.state.finishVotes.length}/${eligibleTotal}) — session is now COMPLETED!`
          : `${activeMember.displayName} voted to finish early (${outcome.state.finishVotes.length}/${eligibleTotal} eligible members voted).`,
      ],
    };
  }

  if (lower === 'finish') {
    if (state.sessionStatus === 'completed') {
      return {
        state,
        tone: 'warn',
        output: ['Session is already marked completed.'],
      };
    }
    const nextState = finishSessionAsOwner(state);
    return {
      state: nextState,
      tone: nextState.matches.length > 0 ? 'match' : 'default',
      output: [
        `Owner completed session ${nextState.sessionId} with ${nextState.matches.length} unanimous match(es).` +
          (nextState.matches.length > 0
            ? ' Cast final votes with `vote 1`, `vote 2`, etc.'
            : ''),
      ],
    };
  }

  if (lower.startsWith('vote ')) {
    if (state.sessionStatus !== 'completed') {
      return {
        state,
        tone: 'warn',
        output: [
          'Final voting requires a completed session. Run `finish` (owner) or unanimous `finish-vote` first.',
        ],
      };
    }
    if (state.matches.length === 0) {
      return {
        state,
        tone: 'warn',
        output: ['No unanimous matches were recorded in this session to vote on.'],
      };
    }

    const arg = trimmed.slice('vote '.length).trim();
    const currentRanked = computeFinalResults(state).ranked;
    let chosenMatch: SimMatchRecord | undefined;

    const numericIndex = Number.parseInt(arg, 10);
    if (
      Number.isInteger(numericIndex) &&
      String(numericIndex) === arg &&
      numericIndex >= 1 &&
      numericIndex <= currentRanked.length
    ) {
      chosenMatch = currentRanked[numericIndex - 1].match;
    } else {
      const needle = arg.toLowerCase();
      chosenMatch = currentRanked.find(
        (entry) =>
          entry.match.id.toLowerCase() === needle ||
          entry.movie.id.toLowerCase() === needle ||
          entry.movie.title.toLowerCase().includes(needle),
      )?.match;
    }

    if (!chosenMatch) {
      return {
        state,
        tone: 'warn',
        output: [
          `Could not resolve match '${arg}'. Available ranked matches: ${currentRanked
            .map((entry, idx) => `${idx + 1}) ${entry.movie.title}`)
            .join(' · ')}`,
        ],
      };
    }

    const nextState = castFinalVote(state, activeMember.id, chosenMatch.id);
    const results = computeFinalResults(nextState);
    const votedMovie =
      results.ranked.find((entry) => entry.match.id === chosenMatch?.id)?.movie.title ??
      chosenMatch.movieId;

    const lines = [
      `${activeMember.displayName} voted for "${votedMovie}" (${results.votesCast}/${results.eligibleMembers} eligible votes cast).`,
      ...results.ranked.map(
        (entry, idx) =>
          `  #${idx + 1} ${entry.movie.title} — ${entry.voteCount} vote(s) [audience ★ ${entry.movie.audienceRating.toFixed(1)}, critic ★ ${entry.movie.criticRating.toFixed(1)}]`,
      ),
    ];

    if (results.winner) {
      lines.push(`TONIGHT'S WINNER: "${results.winner.movie.title}" (${results.winner.movie.releaseYear})!`);
    } else if (results.isTied && results.votesCast >= results.eligibleMembers) {
      lines.push(
        'Top matches are tied on final votes — switch member (`member <name>`) and recast `vote <#>` to break the tie.',
      );
    }

    return {
      state: nextState,
      output: lines,
      tone: results.winner ? 'match' : results.isTied ? 'warn' : 'default',
    };
  }

  if (lower === 'health') {
    const payload = {
      status: 'ok',
      database: 'ok',
      media_server: 'plex',
      media_last_sync: {
        status: 'completed',
        movies_received: state.pool.length,
        movies_created: 0,
        movies_updated: state.pool.length,
        error_message: null,
      },
    };
    return {
      state,
      tone: 'default',
      output: ['HTTP/1.1 200 OK · GET /health', JSON.stringify(payload, null, 2)],
    };
  }

  if (
    lower === 'flask db-migrate' ||
    lower === 'flask --app run.py db-migrate' ||
    lower === 'db-migrate'
  ) {
    return {
      state: appendTxLogs(state, [
        {
          level: 'tx',
          message:
            'SELECT version FROM schema_migrations -> 001_initial.sql, 002_session_state_and_finish_votes.sql, 003_lobbies_undo_and_final_votes.sql (17 tables up to date)',
        },
      ]),
      tone: 'default',
      output: [
        'Applied: none (001_initial.sql, 002_session_state_and_finish_votes.sql, 003_lobbies_undo_and_final_votes.sql already applied across 17 RustyDB tables).',
      ],
    };
  }

  if (
    lower === 'flask media-sync' ||
    lower === 'flask --app run.py media-sync' ||
    lower === 'flask plex-sync' ||
    lower === 'flask --app run.py plex-sync' ||
    lower === 'media-sync'
  ) {
    return {
      state: appendTxLogs(state, [
        {
          level: 'info',
          message: `MediaSyncCoordinator acquired file lock -> normalized ${state.pool.length} movies into RustyDB cache.`,
        },
      ]),
      tone: 'default',
      output: [
        `Received ${state.pool.length}; created 0; updated ${state.pool.length}.`,
      ],
    };
  }

  return {
    state,
    tone: 'warn',
    output: [`Unknown command '${trimmed}'. Type 'help' to see available commands.`],
  };
}
