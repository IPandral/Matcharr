import { describe, expect, it } from 'vitest';
import type { PlaygroundState } from '../types';
import {
  castFinalVote,
  castFinishVote,
  computeFinalResults,
  createPlaygroundState,
  finishSessionAsOwner,
  getMovieVoteCounts,
  getNextMovieForMember,
  normalizePoolWeights,
  PLAYGROUND_PRESETS,
  recordSwipe,
  runTerminalCommand,
  SIM_MOVIES,
  undoLastSwipe,
  updatePoolWeights,
} from './playgroundEngine';

describe('normalizePoolWeights & updatePoolWeights', () => {
  it('defaults to 25/25/50 when all sliders are 0 or non-positive', () => {
    expect(
      normalizePoolWeights({ recentlyAdded: 0, recentlyReleased: 0, random: 0 }),
    ).toEqual({
      recentlyAdded: 25,
      recentlyReleased: 25,
      random: 50,
    });

    expect(
      normalizePoolWeights({
        recentlyAdded: -5,
        recentlyReleased: Number.NaN,
        random: 0,
      }),
    ).toEqual({
      recentlyAdded: 25,
      recentlyReleased: 25,
      random: 50,
    });
  });

  it('normalizes arbitrary weights so they always sum to exactly 100', () => {
    const cases = [
      { input: { recentlyAdded: 10, recentlyReleased: 10, random: 10 } },
      {
        input: { recentlyAdded: 0, recentlyReleased: 100, random: 0 },
        expected: { recentlyAdded: 0, recentlyReleased: 100, random: 0 },
      },
      {
        input: { recentlyAdded: 33, recentlyReleased: 33, random: 34 },
        expected: { recentlyAdded: 33, recentlyReleased: 33, random: 34 },
      },
      {
        input: { recentlyAdded: 1, recentlyReleased: 2, random: 3 },
        expected: { recentlyAdded: 17, recentlyReleased: 33, random: 50 },
      },
    ];

    for (const testCase of cases) {
      const normalized = normalizePoolWeights(testCase.input);
      expect(
        normalized.recentlyAdded + normalized.recentlyReleased + normalized.random,
      ).toBe(100);
      expect(Number.isInteger(normalized.recentlyAdded)).toBe(true);
      expect(Number.isInteger(normalized.recentlyReleased)).toBe(true);
      expect(Number.isInteger(normalized.random)).toBe(true);

      if (testCase.expected) {
        expect(normalized).toEqual(testCase.expected);
      }
    }

    const initial = createPlaygroundState('friday-household');
    const updated = updatePoolWeights(initial, {
      recentlyAdded: 1,
      recentlyReleased: 2,
      random: 3,
    });
    expect(updated.weights).toEqual({
      recentlyAdded: 17,
      recentlyReleased: 33,
      random: 50,
    });
    expect(updated.pool).toHaveLength(initial.pool.length);
  });
});

describe('createPlaygroundState', () => {
  it('initializes all 4 presets cleanly including 3 pre-seeded matches in final-vote', () => {
    expect(PLAYGROUND_PRESETS.map((p) => p.id)).toEqual([
      'friday-household',
      'date-night',
      'conflict-stress',
      'final-vote',
    ]);

    const friday = createPlaygroundState('friday-household');
    expect(friday.sessionStatus).toBe('active');
    expect(friday.members).toHaveLength(3);
    expect(friday.pool).toHaveLength(SIM_MOVIES.length);
    expect(friday.weights).toEqual({
      recentlyAdded: 25,
      recentlyReleased: 25,
      random: 50,
    });
    expect(friday.conflictMode).toBe(false);
    expect(friday.matches).toHaveLength(0);

    const dateNight = createPlaygroundState('date-night');
    expect(dateNight.sessionStatus).toBe('active');
    expect(dateNight.members.map((m) => m.id)).toEqual(['jordan', 'taylor']);
    expect(dateNight.pool.length).toBeGreaterThan(0);
    expect(dateNight.pool.every((movie) => !movie.watched)).toBe(true);
    expect(dateNight.conflictMode).toBe(false);

    const conflictStress = createPlaygroundState('conflict-stress');
    expect(conflictStress.sessionStatus).toBe('active');
    expect(conflictStress.members).toHaveLength(3);
    expect(conflictStress.conflictMode).toBe(true);
    expect(conflictStress.conflictRetriesCount).toBe(0);

    const finalVote = createPlaygroundState('final-vote');
    expect(finalVote.sessionStatus).toBe('completed');
    expect(finalVote.members).toHaveLength(3);
    expect(finalVote.matches).toHaveLength(3);
    expect(finalVote.swipes).toHaveLength(9);
    expect(finalVote.finishVotes).toHaveLength(3);
    expect(finalVote.finalVotes).toEqual({});
  });
});

describe('recordSwipe & unanimous consensus', () => {
  it('does not match on partial likes and triggers exactly one match on unanimous likes', () => {
    let state = createPlaygroundState('friday-household');
    const targetMovieId = state.pool[0].id;

    const first = recordSwipe(state, 'alex', targetMovieId, 'like');
    expect(first.matched).toBe(false);
    expect(first.state.matches).toHaveLength(0);
    state = first.state;

    const second = recordSwipe(state, 'sam', targetMovieId, 'like');
    expect(second.matched).toBe(false);
    expect(second.state.matches).toHaveLength(0);
    expect(getMovieVoteCounts(second.state, targetMovieId)).toEqual({
      likes: 2,
      skips: 0,
      eligibleCount: 3,
      matched: false,
    });
    state = second.state;

    const third = recordSwipe(state, 'maya', targetMovieId, 'like');
    expect(third.matched).toBe(true);
    expect(third.match?.movieId).toBe(targetMovieId);
    expect(third.match?.likedBy).toEqual(['Alex', 'Sam', 'Maya']);
    expect(third.state.matches).toHaveLength(1);
    expect(getMovieVoteCounts(third.state, targetMovieId)).toEqual({
      likes: 3,
      skips: 0,
      eligibleCount: 3,
      matched: true,
    });
  });

  it('prevents a match when any eligible member skips even if all others like', () => {
    let state = createPlaygroundState('friday-household');
    const targetMovieId = state.pool[1].id;

    state = recordSwipe(state, 'alex', targetMovieId, 'like').state;
    const skipOutcome = recordSwipe(state, 'sam', targetMovieId, 'skip');
    expect(skipOutcome.matched).toBe(false);
    state = skipOutcome.state;

    const finalLike = recordSwipe(state, 'maya', targetMovieId, 'like');
    expect(finalLike.matched).toBe(false);
    expect(finalLike.state.matches).toHaveLength(0);
    expect(getMovieVoteCounts(finalLike.state, targetMovieId)).toEqual({
      likes: 2,
      skips: 1,
      eligibleCount: 3,
      matched: false,
    });
  });

  it('rejects duplicate swipes on the same movie by the same member and duplicate idempotency keys', () => {
    const initial = createPlaygroundState('friday-household');
    const firstMovieId = initial.pool[0].id;
    const secondMovieId = initial.pool[1].id;

    const recorded = recordSwipe(
      initial,
      'alex',
      firstMovieId,
      'like',
      'idem-custom-key-001',
    );
    expect(recorded.duplicateRejected).toBe(false);
    expect(recorded.state.swipes).toHaveLength(1);

    const sameMovieDup = recordSwipe(
      recorded.state,
      'alex',
      firstMovieId,
      'skip',
      'idem-different-key',
    );
    expect(sameMovieDup.duplicateRejected).toBe(true);
    expect(sameMovieDup.matched).toBe(false);
    expect(sameMovieDup.state.swipes).toHaveLength(1);

    const reusedIdempotencyKey = recordSwipe(
      recorded.state,
      'sam',
      secondMovieId,
      'like',
      '  idem-custom-key-001  ',
    );
    expect(reusedIdempotencyKey.duplicateRejected).toBe(true);
    expect(reusedIdempotencyKey.matched).toBe(false);
    expect(reusedIdempotencyKey.state.swipes).toHaveLength(1);
    expect(
      reusedIdempotencyKey.state.txLog.some((entry) =>
        entry.message.includes("duplicate idempotency_key 'idem-custom-key-001'"),
      ),
    ).toBe(true);
  });

  it('simulates RustyDB Serialization conflict retries on every 2nd swipe in conflict-stress preset', () => {
    const initial = createPlaygroundState('conflict-stress');
    const movieId = initial.pool[0].id;

    const swipe1 = recordSwipe(initial, 'alex', movieId, 'like');
    expect(swipe1.conflictRetried).toBe(false);
    expect(swipe1.state.conflictRetriesCount).toBe(0);

    const swipe2 = recordSwipe(swipe1.state, 'sam', movieId, 'like');
    expect(swipe2.conflictRetried).toBe(true);
    expect(swipe2.state.conflictRetriesCount).toBe(1);
    expect(
      swipe2.state.txLog.some((entry) =>
        entry.message.includes('Serialization conflict'),
      ),
    ).toBe(true);

    const swipe3 = recordSwipe(swipe2.state, 'maya', movieId, 'like');
    expect(swipe3.conflictRetried).toBe(false);
    expect(swipe3.matched).toBe(true);
    expect(swipe3.state.conflictRetriesCount).toBe(1);
  });
});

describe('undoLastSwipe', () => {
  it('undoes the latest non-matching swipe cleanly and restores the card for that member', () => {
    const initial = createPlaygroundState('date-night');
    const firstMovie = getNextMovieForMember(initial, 'jordan')!;
    const afterSwipe = recordSwipe(initial, 'jordan', firstMovie.id, 'skip').state;
    expect(afterSwipe.swipes).toHaveLength(1);
    expect(getNextMovieForMember(afterSwipe, 'jordan')?.id).not.toBe(firstMovie.id);

    const undone = undoLastSwipe(afterSwipe, 'jordan');
    expect(undone.error).toBeUndefined();
    expect(undone.undone?.movieId).toBe(firstMovie.id);
    expect(undone.undone?.decision).toBe('skip');
    expect(undone.state.swipes).toHaveLength(0);
    expect(getNextMovieForMember(undone.state, 'jordan')?.id).toBe(firstMovie.id);
  });

  it('blocks undoing a swipe whose movie already produced a confirmed match', () => {
    let state = createPlaygroundState('date-night');
    const movieId = state.pool[0].id;

    state = recordSwipe(state, 'jordan', movieId, 'like').state;
    const matchSwipe = recordSwipe(state, 'taylor', movieId, 'like');
    expect(matchSwipe.matched).toBe(true);

    const blocked = undoLastSwipe(matchSwipe.state, 'taylor');
    expect(blocked.undone).toBeNull();
    expect(blocked.error).toBe(
      'Cannot undo a swipe that already produced a confirmed match.',
    );
    expect(blocked.state.swipes).toHaveLength(2);
    expect(blocked.state.matches).toHaveLength(1);
  });

  it('blocks undo when the session is completed', () => {
    const completedState = createPlaygroundState('final-vote');
    const blocked = undoLastSwipe(completedState, 'alex');
    expect(blocked.undone).toBeNull();
    expect(blocked.error).toBe(
      'Cannot undo a swipe after the session has completed.',
    );
  });
});

describe('castFinishVote & finishSessionAsOwner', () => {
  it('transitions session to completed once unanimous finish votes are cast', () => {
    let state = createPlaygroundState('date-night');

    const firstVote = castFinishVote(state, 'jordan');
    expect(firstVote.completed).toBe(false);
    expect(firstVote.state.sessionStatus).toBe('active');
    expect(firstVote.state.finishVotes).toEqual(['jordan']);

    // Duplicate finish vote by same member does not complete early
    const duplicateVote = castFinishVote(firstVote.state, 'jordan');
    expect(duplicateVote.completed).toBe(false);
    expect(duplicateVote.state.finishVotes).toEqual(['jordan']);

    const finalVote = castFinishVote(duplicateVote.state, 'taylor');
    expect(finalVote.completed).toBe(true);
    expect(finalVote.state.sessionStatus).toBe('completed');
    expect(finalVote.state.finishVotes).toEqual(['jordan', 'taylor']);
  });

  it('allows the room owner to finish an active session immediately', () => {
    const active = createPlaygroundState('friday-household');
    const finished = finishSessionAsOwner(active);
    expect(finished.sessionStatus).toBe('completed');
  });
});

describe('castFinalVote & computeFinalResults', () => {
  it('ranks matches by voteCount DESC, audienceRating DESC, criticRating DESC, then matchedAt ASC', () => {
    // Construct a completed session testing all 4 comparator tiers deterministically
    const base = createPlaygroundState('friday-household');
    const customPool = [
      {
        ...SIM_MOVIES[0],
        id: 'mov-low-rating-most-votes',
        title: 'Most Votes Winner',
        audienceRating: 7.0,
        criticRating: 7.0,
      },
      {
        ...SIM_MOVIES[1],
        id: 'mov-higher-audience',
        title: 'Higher Audience',
        audienceRating: 9.0,
        criticRating: 8.0,
      },
      {
        ...SIM_MOVIES[2],
        id: 'mov-higher-critic',
        title: 'Higher Critic',
        audienceRating: 8.6,
        criticRating: 9.5,
      },
      {
        ...SIM_MOVIES[3],
        id: 'mov-earlier-timestamp',
        title: 'Earlier Timestamp',
        audienceRating: 8.6,
        criticRating: 9.2,
      },
      {
        ...SIM_MOVIES[4],
        id: 'mov-later-timestamp',
        title: 'Later Timestamp',
        audienceRating: 8.6,
        criticRating: 9.2,
      },
    ];

    let state: PlaygroundState = {
      ...base,
      sessionStatus: 'completed',
      pool: customPool,
      matches: [
        {
          id: 'match-later',
          movieId: 'mov-later-timestamp',
          matchedAt: 500,
          likedBy: ['Alex', 'Sam', 'Maya'],
        },
        {
          id: 'match-earlier',
          movieId: 'mov-earlier-timestamp',
          matchedAt: 200,
          likedBy: ['Alex', 'Sam', 'Maya'],
        },
        {
          id: 'match-critic',
          movieId: 'mov-higher-critic',
          matchedAt: 400,
          likedBy: ['Alex', 'Sam', 'Maya'],
        },
        {
          id: 'match-audience',
          movieId: 'mov-higher-audience',
          matchedAt: 600,
          likedBy: ['Alex', 'Sam', 'Maya'],
        },
        {
          id: 'match-votes',
          movieId: 'mov-low-rating-most-votes',
          matchedAt: 900,
          likedBy: ['Alex', 'Sam', 'Maya'],
        },
      ],
    };

    // Cast 1 vote for match-votes; remaining 4 matches all have 0 votes and test tie-breakers
    state = castFinalVote(state, 'alex', 'match-votes');
    const summary = computeFinalResults(state);

    expect(summary.ranked.map((entry) => entry.match.id)).toEqual([
      'match-votes', // 1 vote (voteCount DESC)
      'match-audience', // 0 votes, audience 9.0 (audienceRating DESC)
      'match-critic', // 0 votes, audience 8.6, critic 9.5 (criticRating DESC)
      'match-earlier', // 0 votes, audience 8.6, critic 9.2, matchedAt 200 (matchedAt ASC)
      'match-later', // 0 votes, audience 8.6, critic 9.2, matchedAt 500 (matchedAt ASC)
    ]);
    // Only 1 of 3 eligible members has voted so far, so winner is not yet declared
    expect(summary.votesCast).toBe(1);
    expect(summary.winner).toBeNull();
    expect(summary.isTied).toBe(false);
  });

  it('marks isTied=true with winner=null on a top vote tie and declares a single winner once untied', () => {
    let state = createPlaygroundState('final-vote');
    const [m1, m2, m3] = state.matches;

    // 1-1-1 three-way tie across all 3 eligible members
    state = castFinalVote(state, 'alex', m1.id);
    state = castFinalVote(state, 'sam', m2.id);
    state = castFinalVote(state, 'maya', m3.id);

    const tiedResults = computeFinalResults(state);
    expect(tiedResults.votesCast).toBe(3);
    expect(tiedResults.eligibleMembers).toBe(3);
    expect(tiedResults.isTied).toBe(true);
    expect(tiedResults.winner).toBeNull();

    // Sam updates final vote to m2 -> m3? Switch Sam to m1 so m1 wins 2-1-0
    state = castFinalVote(state, 'sam', m1.id);
    const untiedResults = computeFinalResults(state);
    expect(untiedResults.votesCast).toBe(3);
    expect(untiedResults.isTied).toBe(false);
    expect(untiedResults.winner?.match.id).toBe(m1.id);
    expect(untiedResults.winner?.voteCount).toBe(2);
  });
});

describe('runTerminalCommand', () => {
  it('handles help, status, member, health, flask db-migrate, and flask media-sync commands', () => {
    let state = createPlaygroundState('friday-household');

    const helpRes = runTerminalCommand(state, 'help');
    expect(helpRes.output.join('\n')).toContain('Matcharr Interactive Engine Commands:');

    const statusRes = runTerminalCommand(state, 'status');
    expect(statusRes.output.join('\n')).toContain('Room: Friday Living Room');
    expect(statusRes.output.join('\n')).toContain('Active member: Alex (owner)');

    const memberRes = runTerminalCommand(state, 'member sam');
    expect(memberRes.state.activeMemberId).toBe('sam');
    expect(memberRes.output[0]).toContain('Switched active participant cookie context to Sam');
    state = memberRes.state;

    const healthRes = runTerminalCommand(state, 'health');
    expect(healthRes.output[0]).toContain('HTTP/1.1 200 OK · GET /health');
    const healthPayload = JSON.parse(healthRes.output[1]) as {
      status: string;
      database: string;
    };
    expect(healthPayload.status).toBe('ok');
    expect(healthPayload.database).toBe('ok');

    const migrateRes = runTerminalCommand(state, 'flask db-migrate');
    expect(migrateRes.output[0]).toContain('001_initial.sql');
    expect(migrateRes.output[0]).toContain('17 RustyDB tables');

    const syncRes = runTerminalCommand(migrateRes.state, 'flask media-sync');
    expect(syncRes.output[0]).toBe(
      `Received ${state.pool.length}; created 0; updated ${state.pool.length}.`,
    );
  });

  it('handles like, undo, peers like, finish, vote, preset, reset, and unknown commands end-to-end', () => {
    let state = createPlaygroundState('friday-household');

    // like + undo on first card
    const likeFirst = runTerminalCommand(state, 'like');
    expect(likeFirst.state.swipes).toHaveLength(1);
    expect(likeFirst.output[0]).toContain('Alex swiped LIKE');

    const undoFirst = runTerminalCommand(likeFirst.state, 'undo');
    expect(undoFirst.state.swipes).toHaveLength(0);
    expect(undoFirst.output[0]).toContain("Undid Alex's 'like' swipe");

    // like + peers like -> unanimous match
    const likeAgain = runTerminalCommand(undoFirst.state, 'like');
    const peersLike = runTerminalCommand(likeAgain.state, 'peers like');
    expect(peersLike.tone).toBe('match');
    expect(peersLike.state.matches).toHaveLength(1);
    expect(peersLike.output.join('\n')).toContain('UNANIMOUS MATCH RECORDED');

    // finish as owner -> vote across all 3 members
    const finished = runTerminalCommand(peersLike.state, 'finish');
    expect(finished.state.sessionStatus).toBe('completed');
    state = finished.state;

    state = runTerminalCommand(state, 'vote 1').state;
    state = runTerminalCommand(state, 'member sam').state;
    state = runTerminalCommand(state, 'vote 1').state;
    state = runTerminalCommand(state, 'member maya').state;
    const finalVoteCmd = runTerminalCommand(state, 'vote 1');
    expect(finalVoteCmd.tone).toBe('match');
    expect(finalVoteCmd.output.join('\n')).toContain("TONIGHT'S WINNER:");

    // preset switching & reset
    const loadedPreset = runTerminalCommand(finalVoteCmd.state, 'preset date-night');
    expect(loadedPreset.state.sessionId).toBe('sess-date-night-01');
    expect(loadedPreset.state.members).toHaveLength(2);

    const dirtyDateNight = runTerminalCommand(loadedPreset.state, 'like').state;
    expect(dirtyDateNight.swipes).toHaveLength(1);

    const resetRes = runTerminalCommand(dirtyDateNight, 'reset');
    expect(resetRes.state.sessionId).toBe('sess-date-night-01');
    expect(resetRes.state.swipes).toHaveLength(0);

    // unknown command handling
    const unknownRes = runTerminalCommand(resetRes.state, 'nonexistent-cmd');
    expect(unknownRes.tone).toBe('warn');
    expect(unknownRes.output[0]).toBe(
      "Unknown command 'nonexistent-cmd'. Type 'help' to see available commands.",
    );
  });
});
