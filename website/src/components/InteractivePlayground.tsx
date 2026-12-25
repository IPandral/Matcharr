import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Database,
  Flag,
  Heart,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Sparkles,
  Star,
  Terminal,
  Undo2,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  PLAYGROUND_PRESETS,
  castFinalVote,
  castFinishVote,
  computeFinalResults,
  createPlaygroundState,
  finishSessionAsOwner,
  getMovieVoteCounts,
  getNextMovieForMember,
  normalizePoolWeights,
  recordSwipe,
  runTerminalCommand,
  simulatePeersSwipe,
  undoLastSwipe,
  updatePoolWeights,
} from '../lib/playgroundEngine';
import type { PlaygroundState, PoolWeights, SimMovie } from '../types';

interface TerminalLine {
  id: string;
  kind: 'prompt' | 'default' | 'match' | 'warn';
  text: string;
}

interface ToastMessage {
  tone: 'match' | 'warn' | 'info';
  text: string;
}

const TERMINAL_CHIPS = [
  'help',
  'like',
  'peers like',
  'undo',
  'status',
  'health',
  'flask media-sync',
] as const;

const SOURCE_FEED_LABELS: Record<SimMovie['sourceFeed'], string> = {
  recently_added: 'Recently Added',
  recently_released: 'Recently Released',
  random: 'Random Discovery',
  bonus_suggestion: 'Lobby Bonus Pick',
};

function makeInitialTerminalLines(state: PlaygroundState): TerminalLine[] {
  return [
    {
      id: 'boot-1',
      kind: 'default',
      text: `Matcharr Simulator ready · Room "${state.roomName}" [${state.inviteCode}] · status=${state.sessionStatus}`,
    },
    {
      id: 'boot-2',
      kind: 'default',
      text: 'Type `help` or click a command chip below to drive the RustyDB transaction engine.',
    },
  ];
}

function findSmartPeerTargetMovie(state: PlaygroundState): SimMovie | null {
  const hasUnswipedPeer = (movieId: string) =>
    state.members.some(
      (member) =>
        member.isEligible &&
        member.id !== state.activeMemberId &&
        !state.swipes.some(
          (swipe) => swipe.participantId === member.id && swipe.movieId === movieId,
        ),
    );

  for (let idx = state.swipes.length - 1; idx >= 0; idx -= 1) {
    const swipe = state.swipes[idx];
    if (swipe.participantId === state.activeMemberId) {
      if (hasUnswipedPeer(swipe.movieId)) {
        return state.pool.find((movie) => movie.id === swipe.movieId) ?? null;
      }
      break;
    }
  }

  const activeNext = getNextMovieForMember(state, state.activeMemberId);
  if (activeNext && hasUnswipedPeer(activeNext.id)) {
    return activeNext;
  }

  return state.pool.find((movie) => hasUnswipedPeer(movie.id)) ?? null;
}

function truncateKey(key: string): string {
  if (key.length <= 22) {
    return key;
  }
  return `${key.slice(0, 12)}…${key.slice(-8)}`;
}

export function InteractivePlayground() {
  const [presetId, setPresetId] = useState<string>('friday-household');
  const [state, setState] = useState<PlaygroundState>(() =>
    createPlaygroundState('friday-household'),
  );
  const [rightTab, setRightTab] = useState<'terminal' | 'inspector'>('terminal');
  const [mixerOpen, setMixerOpen] = useState<boolean>(false);
  const [draftWeights, setDraftWeights] = useState<PoolWeights>({
    recentlyAdded: 25,
    recentlyReleased: 25,
    random: 50,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>(() =>
    makeInitialTerminalLines(createPlaygroundState('friday-household')),
  );
  const [commandInput, setCommandInput] = useState<string>('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);

  const terminalOutputRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollTerminalRef = useRef<boolean>(false);
  const lineCounterRef = useRef<number>(10);

  // Scroll ONLY inside the terminal output box and ONLY after an explicit user command.
  useEffect(() => {
    if (!shouldScrollTerminalRef.current) {
      return;
    }
    shouldScrollTerminalRef.current = false;
    const container = terminalOutputRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [terminalLines]);

  const activeMember = useMemo(
    () =>
      state.members.find((member) => member.id === state.activeMemberId) ??
      state.members[0],
    [state.members, state.activeMemberId],
  );

  const currentMovie = useMemo(
    () => getNextMovieForMember(state, activeMember.id),
    [state, activeMember.id],
  );

  const currentMovieVotes = useMemo(
    () =>
      currentMovie
        ? getMovieVoteCounts(state, currentMovie.id)
        : { likes: 0, skips: 0, eligibleCount: state.members.length, matched: false },
    [state, currentMovie],
  );

  const finalResults = useMemo(() => computeFinalResults(state), [state]);
  const normalizedDraftWeights = useMemo(
    () => normalizePoolWeights(draftWeights),
    [draftWeights],
  );

  const eligibleCount = useMemo(
    () => state.members.filter((member) => member.isEligible).length,
    [state.members],
  );

  const movieTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const movie of state.pool) {
      map.set(movie.id, movie.title);
    }
    return map;
  }, [state.pool]);

  const memberNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of state.members) {
      map.set(member.id, member.displayName);
    }
    return map;
  }, [state.members]);

  const loadPreset = (nextPresetId: string) => {
    const fresh = createPlaygroundState(nextPresetId);
    setPresetId(nextPresetId);
    setState(fresh);
    setDraftWeights(fresh.weights);
    setToast(null);
    setTerminalLines(makeInitialTerminalLines(fresh));
  };

  const handleSwipe = (decision: 'like' | 'skip') => {
    if (!currentMovie || state.sessionStatus !== 'active') {
      return;
    }
    const result = recordSwipe(state, activeMember.id, currentMovie.id, decision);
    setState(result.state);

    if (result.matched) {
      setToast({
        tone: 'match',
        text: `Unanimous match recorded: "${currentMovie.title}" (${currentMovie.releaseYear})!`,
      });
    } else if (result.conflictRetried) {
      setToast({
        tone: 'warn',
        text: `RustyDB Serialization conflict retried cleanly (attempt 2/3) for ${activeMember.displayName}'s ${decision.toUpperCase()} on "${currentMovie.title}".`,
      });
    } else if (decision === 'skip') {
      setToast({
        tone: 'info',
        text: `${activeMember.displayName} skipped "${currentMovie.title}" — unanimous match vetoed.`,
      });
    } else {
      const counts = getMovieVoteCounts(result.state, currentMovie.id);
      setToast({
        tone: 'info',
        text: `${activeMember.displayName} liked "${currentMovie.title}" (${counts.likes}/${counts.eligibleCount} likes).`,
      });
    }
  };

  const handleUndo = () => {
    const outcome = undoLastSwipe(state, activeMember.id);
    setState(outcome.state);
    if (!outcome.undone) {
      setToast({
        tone: 'warn',
        text: outcome.error ?? 'Unable to undo last swipe.',
      });
      return;
    }
    const title = movieTitleById.get(outcome.undone.movieId) ?? outcome.undone.movieId;
    setToast({
      tone: 'info',
      text: `Undid ${activeMember.displayName}'s ${outcome.undone.decision.toUpperCase()} on "${title}" and restored card.`,
    });
  };

  const handlePeersAction = (agreeRatio: 1 | 0) => {
    if (state.sessionStatus !== 'active') {
      return;
    }
    const targetMovie = findSmartPeerTargetMovie(state);
    if (!targetMovie) {
      setToast({
        tone: 'warn',
        text: 'All eligible peers have already swiped every title in this session.',
      });
      return;
    }

    const prevMatchCount = state.matches.length;
    const nextState = simulatePeersSwipe(state, targetMovie.id, agreeRatio);
    setState(nextState);

    const createdMatch = nextState.matches.length > prevMatchCount;
    const counts = getMovieVoteCounts(nextState, targetMovie.id);

    if (createdMatch) {
      setToast({
        tone: 'match',
        text: `Peers liked "${targetMovie.title}" -> UNANIMOUS MATCH (${counts.likes}/${counts.eligibleCount})!`,
      });
    } else if (agreeRatio === 0) {
      setToast({
        tone: 'warn',
        text: `Peers skipped "${targetMovie.title}" (${counts.likes} likes, ${counts.skips} skips) — vetoed.`,
      });
    } else {
      setToast({
        tone: 'info',
        text: `Peers liked "${targetMovie.title}" (${counts.likes}/${counts.eligibleCount} likes).`,
      });
    }
  };

  const handleFinishVote = () => {
    const outcome = castFinishVote(state, activeMember.id);
    setState(outcome.state);
    if (outcome.completed) {
      setToast({
        tone: 'match',
        text: `All ${eligibleCount} eligible members voted to finish — session completed!`,
      });
    } else {
      setToast({
        tone: 'info',
        text: `${activeMember.displayName} voted to finish (${outcome.state.finishVotes.length}/${eligibleCount}).`,
      });
    }
  };

  const handleOwnerFinish = () => {
    const nextState = finishSessionAsOwner(state);
    setState(nextState);
    setToast({
      tone: nextState.matches.length > 0 ? 'match' : 'info',
      text: `Room owner completed session with ${nextState.matches.length} unanimous match(es).`,
    });
  };

  const handleFinalVote = (matchId: string) => {
    const nextState = castFinalVote(state, activeMember.id, matchId);
    setState(nextState);
    const updatedResults = computeFinalResults(nextState);
    if (updatedResults.winner) {
      setToast({
        tone: 'match',
        text: `Tonight's Winner decided: "${updatedResults.winner.movie.title}" (${updatedResults.winner.voteCount}/${updatedResults.eligibleMembers} votes)!`,
      });
    } else if (updatedResults.isTied && updatedResults.votesCast >= updatedResults.eligibleMembers) {
      setToast({
        tone: 'warn',
        text: 'Final vote is tied at the top! Switch member and change a vote to break the tie.',
      });
    } else {
      setToast({
        tone: 'info',
        text: `Recorded ${activeMember.displayName}'s final vote (${updatedResults.votesCast}/${updatedResults.eligibleMembers} cast).`,
      });
    }
  };

  const handleWeightSliderChange = (key: keyof PoolWeights, value: number) => {
    const updatedDraft: PoolWeights = {
      ...draftWeights,
      [key]: value,
    };
    setDraftWeights(updatedDraft);
    setState((prev) => updatePoolWeights(prev, updatedDraft));
  };

  const executeTerminalCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      return;
    }

    const result = runTerminalCommand(state, trimmed);
    setState(result.state);
    setDraftWeights(result.state.weights);

    if (trimmed.toLowerCase() === 'clear') {
      shouldScrollTerminalRef.current = true;
      setTerminalLines([
        {
          id: `line-${(lineCounterRef.current += 1)}`,
          kind: 'default',
          text: 'Cleared terminal output and RustyDB transaction log.',
        },
      ]);
    } else {
      const nextEntries: TerminalLine[] = [
        {
          id: `line-${(lineCounterRef.current += 1)}`,
          kind: 'prompt',
          text: `$ ${trimmed}`,
        },
        ...result.output.map((line) => ({
          id: `line-${(lineCounterRef.current += 1)}`,
          kind: result.tone ?? 'default',
          text: line,
        })),
      ];
      shouldScrollTerminalRef.current = true;
      setTerminalLines((prev) => [...prev, ...nextEntries]);
    }

    setCommandHistory((prev) => {
      if (prev[prev.length - 1] === trimmed) {
        return prev;
      }
      return [...prev, trimmed];
    });
    setHistoryCursor(-1);
    setCommandInput('');
  };

  const handleTerminalKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      executeTerminalCommand(commandInput);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (commandHistory.length === 0) {
        return;
      }
      event.preventDefault();
      const nextIndex =
        historyCursor === -1
          ? commandHistory.length - 1
          : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextIndex);
      setCommandInput(commandHistory[nextIndex]);
      return;
    }

    if (event.key === 'ArrowDown') {
      if (commandHistory.length === 0 || historyCursor === -1) {
        return;
      }
      event.preventDefault();
      if (historyCursor >= commandHistory.length - 1) {
        setHistoryCursor(-1);
        setCommandInput('');
      } else {
        const nextIndex = historyCursor + 1;
        setHistoryCursor(nextIndex);
        setCommandInput(commandHistory[nextIndex]);
      }
    }
  };

  const handleCardKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (state.sessionStatus !== 'active') {
      return;
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      handleSwipe('skip');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      handleSwipe('like');
    } else if (event.key === 'u' || event.key === 'U') {
      event.preventDefault();
      handleUndo();
    }
  };

  return (
    <section
      id="demo"
      className="scroll-mt-20 border-b border-[#2a303c]/80 bg-[#0d1017] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-3xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#3ddc97]">
              Interactive Live Simulator
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
              Test Matcharr&apos;s unanimous consensus &amp; RustyDB transactions live.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
              Switch household members, simulate peer likes or vetoes, inspect
              idempotent swipe rows and conflict retries, or run CLI/API commands right
              in your browser.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadPreset(presetId)}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl border border-[#2a303c] bg-[#141821] px-4 py-2.5 font-mono text-xs font-medium text-[#f7f7f2] transition-colors hover:border-[#f5b942]/60 hover:text-[#ffd47a] lg:self-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Preset</span>
          </button>
        </div>

        {/* Preset Selector Bar */}
        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PLAYGROUND_PRESETS.map((preset) => {
            const active = preset.id === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadPreset(preset.id)}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                  active
                    ? 'border-[#f5b942] bg-[#f5b942]/10'
                    : 'border-[#2a303c] bg-[#141821] hover:border-[#9da4b3]/45 hover:bg-[#1b202b]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#f7f7f2]">
                    {preset.label}
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      active
                        ? 'bg-[#f5b942]/20 text-[#ffd47a]'
                        : 'bg-[#1b202b] text-[#9da4b3]'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9da4b3]">
                  {preset.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Room Metadata Telemetry Strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2a303c] bg-[#141821] px-4 py-3 font-mono text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-semibold text-[#f7f7f2]">{state.roomName}</span>
            <span className="text-[#9da4b3]">
              invite: <strong className="text-[#ffd47a]">{state.inviteCode}</strong>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] uppercase ${
                state.sessionStatus === 'active'
                  ? 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                  : 'border-[#f5b942]/40 bg-[#f5b942]/10 text-[#ffd47a]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  state.sessionStatus === 'active' ? 'bg-[#3ddc97]' : 'bg-[#f5b942]'
                }`}
              />
              {state.sessionStatus}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[#9da4b3]">
            <span>
              Matches: <strong className="text-[#3ddc97]">{state.matches.length}</strong>
            </span>
            <span>
              Swipes: <strong className="text-[#f7f7f2]">{state.swipes.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              Conflict retries:{' '}
              <strong
                className={
                  state.conflictRetriesCount > 0 ? 'text-[#f5b942]' : 'text-[#58a6ff]'
                }
              >
                {state.conflictRetriesCount}
              </strong>
            </span>
          </div>
        </div>

        {/* Split Workspace */}
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* LEFT PANE: Swipe & Consensus Stage */}
          <div className="flex flex-col gap-4 rounded-2xl border border-[#2a303c] bg-[#141821] p-5 xl:col-span-7">
            {/* Active Member Switcher + Quick Peer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a303c] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#9da4b3]">
                  <Users className="h-3.5 w-3.5 text-[#f5b942]" />
                  <span>Acting as:</span>
                </span>
                {state.members.map((member) => {
                  const selected = member.id === activeMember.id;
                  const swipedCount = state.swipes.filter(
                    (s) => s.participantId === member.id,
                  ).length;
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() =>
                        setState((prev) => ({ ...prev, activeMemberId: member.id }))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#f5b942] bg-[#f5b942]/15 text-[#ffd47a]'
                          : 'border-[#2a303c] bg-[#1b202b] text-[#9da4b3] hover:text-[#f7f7f2]'
                      }`}
                    >
                      <span>{member.displayName}</span>
                      {member.role === 'owner' && (
                        <span className="rounded bg-[#0b0d12]/70 px-1 py-0.5 font-mono text-[9px] uppercase text-[#f5b942]">
                          owner
                        </span>
                      )}
                      <span className="font-mono text-[10px] opacity-75">
                        {swipedCount}/{state.pool.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {state.sessionStatus === 'active' && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePeersAction(1)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#3ddc97]/40 bg-[#3ddc97]/10 px-2.5 py-1.5 font-mono text-xs font-medium text-[#3ddc97] transition-colors hover:bg-[#3ddc97]/20"
                  >
                    <Heart className="h-3.5 w-3.5" />
                    <span>Peers Like</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePeersAction(0)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ff5c69]/40 bg-[#ff5c69]/10 px-2.5 py-1.5 font-mono text-xs font-medium text-[#ff5c69] transition-colors hover:bg-[#ff5c69]/20"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Peers Skip</span>
                  </button>
                </div>
              )}
            </div>

            {/* Collapsible Weighted Pool Mixer */}
            <div className="rounded-xl border border-[#2a303c] bg-[#0f131b]">
              <button
                type="button"
                onClick={() => setMixerOpen((open) => !open)}
                aria-expanded={mixerOpen}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-[#1b202b]/60"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[#f7f7f2]">
                  <Sliders className="h-3.5 w-3.5 text-[#f5b942]" />
                  <span>Weighted Pool Mixer</span>
                  <span className="font-mono text-[11px] text-[#9da4b3]">
                    ({normalizedDraftWeights.recentlyAdded}% Added ·{' '}
                    {normalizedDraftWeights.recentlyReleased}% Released ·{' '}
                    {normalizedDraftWeights.random}% Random)
                  </span>
                </span>
                {mixerOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#9da4b3]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#9da4b3]" />
                )}
              </button>

              {mixerOpen && (
                <div className="grid grid-cols-1 gap-3 border-t border-[#2a303c] p-3.5 sm:grid-cols-3">
                  {(
                    [
                      {
                        key: 'recentlyAdded',
                        label: 'Recently Added',
                        pct: normalizedDraftWeights.recentlyAdded,
                      },
                      {
                        key: 'recentlyReleased',
                        label: 'Recently Released',
                        pct: normalizedDraftWeights.recentlyReleased,
                      },
                      {
                        key: 'random',
                        label: 'Random',
                        pct: normalizedDraftWeights.random,
                      },
                    ] as const
                  ).map((slider) => (
                    <label key={slider.key} className="block space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="text-[#9da4b3]">{slider.label}</span>
                        <span className="font-semibold text-[#ffd47a]">
                          {slider.pct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={draftWeights[slider.key]}
                        onChange={(e) =>
                          handleWeightSliderChange(
                            slider.key,
                            Number(e.target.value),
                          )
                        }
                        className="h-1.5 w-full cursor-pointer accent-[#f5b942]"
                      />
                    </label>
                  ))}
                  <p className="font-mono text-[11px] text-[#9da4b3] sm:col-span-3">
                    Uses largest-remainder normalization (always sums to 100%). Active
                    session pools stay frozen until the next lobby launches.
                  </p>
                </div>
              )}
            </div>

            {/* Live Action Toast */}
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                  toast.tone === 'match'
                    ? 'border-[#3ddc97]/50 bg-[#3ddc97]/10 text-[#3ddc97]'
                    : toast.tone === 'warn'
                      ? 'border-[#ff5c69]/50 bg-[#ff5c69]/10 text-[#ff5c69]'
                      : 'border-[#58a6ff]/40 bg-[#58a6ff]/10 text-[#f7f7f2]'
                }`}
              >
                {toast.tone === 'match' ? (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                ) : toast.tone === 'warn' ? (
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#58a6ff]" />
                )}
                <span className="leading-relaxed">{toast.text}</span>
              </div>
            )}

            {/* ACTIVE SWIPE STAGE */}
            {state.sessionStatus === 'active' ? (
              <div className="flex flex-1 flex-col justify-between gap-4">
                {currentMovie ? (
                  <div
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown}
                    aria-label={`Movie card: ${currentMovie.title}. Press Left Arrow to skip, Right Arrow to like, or U to undo.`}
                    className="overflow-hidden rounded-2xl border border-[#2a303c] bg-[#0b0d12] transition-colors focus:border-[#f5b942] focus:outline-none"
                  >
                    {/* Poster Gradient Header */}
                    <div
                      style={{
                        background: `linear-gradient(135deg, ${currentMovie.posterGradient[0]} 0%, ${currentMovie.posterGradient[1]} 55%, ${currentMovie.posterGradient[2]} 100%)`,
                      }}
                      className="relative flex min-h-[188px] flex-col justify-between p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-white/20 bg-black/45 px-2.5 py-1 font-mono text-[11px] font-medium text-[#f7f7f2] backdrop-blur-sm">
                          {SOURCE_FEED_LABELS[currentMovie.sourceFeed]}
                        </span>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className="rounded border border-white/20 bg-black/45 px-2 py-0.5 text-[#f7f7f2]">
                            {currentMovie.contentRating}
                          </span>
                          <span className="rounded border border-white/20 bg-black/45 px-2 py-0.5 text-[#f7f7f2]">
                            {currentMovie.watched ? 'Watched' : 'Unwatched'}
                          </span>
                        </div>
                      </div>

                      <div className="mt-6">
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <h3 className="text-2xl font-extrabold tracking-tight text-white drop-shadow">
                            {currentMovie.title}
                          </h3>
                          <span className="font-mono text-sm font-medium text-white/80">
                            ({currentMovie.releaseYear})
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-white/90">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {currentMovie.durationMinutes} min
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#ffd47a]">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            Audience {currentMovie.audienceRating.toFixed(1)}
                          </span>
                          <span className="inline-flex items-center gap-1 text-white/85">
                            Critic {currentMovie.criticRating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Body & Consensus Progress */}
                    <div className="space-y-4 p-5">
                      <div className="flex flex-wrap gap-1.5">
                        {currentMovie.genres.map((genre) => (
                          <span
                            key={genre}
                            className="rounded-md border border-[#2a303c] bg-[#141821] px-2.5 py-0.5 font-mono text-[11px] text-[#9da4b3]"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>

                      <p className="text-sm leading-relaxed text-[#9da4b3]">
                        {currentMovie.summary}
                      </p>

                      {/* Unanimous Consensus Progress */}
                      <div className="rounded-xl border border-[#2a303c] bg-[#141821] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                          <span className="text-[#f7f7f2]">
                            Unanimous Consensus Progress
                          </span>
                          <div className="flex items-center gap-3">
                            <span className="text-[#3ddc97]">
                              {currentMovieVotes.likes} / {currentMovieVotes.eligibleCount}{' '}
                              liked
                            </span>
                            <span
                              className={
                                currentMovieVotes.skips > 0
                                  ? 'text-[#ff5c69]'
                                  : 'text-[#9da4b3]'
                              }
                            >
                              {currentMovieVotes.skips} skipped
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#0b0d12]">
                          <div
                            className={`h-full transition-all duration-300 ${
                              currentMovieVotes.skips > 0
                                ? 'bg-[#ff5c69]'
                                : 'bg-[#3ddc97]'
                            }`}
                            style={{
                              width: `${
                                currentMovieVotes.eligibleCount > 0
                                  ? Math.min(
                                      100,
                                      Math.round(
                                        (currentMovieVotes.likes /
                                          currentMovieVotes.eligibleCount) *
                                          100,
                                      ),
                                    )
                                  : 0
                              }%`,
                            }}
                          />
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {state.members.map((member) => {
                            const memberSwipe = state.swipes.find(
                              (s) =>
                                s.movieId === currentMovie.id &&
                                s.participantId === member.id,
                            );
                            return (
                              <span
                                key={member.id}
                                className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                                  memberSwipe?.decision === 'like'
                                    ? 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                                    : memberSwipe?.decision === 'skip'
                                      ? 'border-[#ff5c69]/40 bg-[#ff5c69]/10 text-[#ff5c69]'
                                      : 'border-[#2a303c] bg-[#1b202b] text-[#9da4b3]'
                                }`}
                              >
                                {member.displayName}:{' '}
                                {memberSwipe ? memberSwipe.decision.toUpperCase() : 'pending'}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#2a303c] bg-[#0b0d12]/70 p-8 text-center">
                    <CheckCircle2 className="h-9 w-9 text-[#3ddc97]" />
                    <h3 className="mt-3 text-lg font-bold text-[#f7f7f2]">
                      {activeMember.displayName} finished all {state.pool.length} cards
                    </h3>
                    <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#9da4b3]">
                      Switch to another room member above, click{' '}
                      <strong className="text-[#3ddc97]">Peers Like</strong>, or finish
                      the session to move into final voting.
                    </p>
                  </div>
                )}

                {/* Primary Swipe Action Bar */}
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      disabled={!currentMovie}
                      onClick={() => handleSwipe('skip')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#ff5c69]/50 bg-[#ff5c69]/12 px-4 py-3 text-sm font-semibold text-[#ff5c69] transition-colors hover:bg-[#ff5c69]/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <X className="h-4 w-4" />
                      <span>Skip</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleUndo}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#2a303c] bg-[#1b202b] px-4 py-3 text-sm font-semibold text-[#f7f7f2] transition-colors hover:border-[#f5b942]/60 hover:text-[#ffd47a]"
                    >
                      <Undo2 className="h-4 w-4" />
                      <span>Undo</span>
                    </button>

                    <button
                      type="button"
                      disabled={!currentMovie}
                      onClick={() => handleSwipe('like')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#3ddc97]/50 bg-[#3ddc97]/15 px-4 py-3 text-sm font-semibold text-[#3ddc97] transition-colors hover:bg-[#3ddc97]/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Heart className="h-4 w-4" />
                      <span>Like</span>
                    </button>
                  </div>

                  {/* Secondary Finish Controls + Keyboard Hint */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a303c] pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleFinishVote}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a303c] bg-[#0f131b] px-3 py-1.5 font-mono text-xs text-[#f7f7f2] transition-colors hover:border-[#f5b942]/50"
                      >
                        <Vote className="h-3.5 w-3.5 text-[#f5b942]" />
                        <span>
                          Vote to Finish ({state.finishVotes.length}/{eligibleCount})
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOwnerFinish}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#f5b942]/35 bg-[#f5b942]/10 px-3 py-1.5 font-mono text-xs text-[#ffd47a] transition-colors hover:bg-[#f5b942]/20"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>Owner: Finish Now</span>
                      </button>
                    </div>

                    <span className="font-mono text-[11px] text-[#9da4b3]">
                      Focus card: <kbd className="rounded bg-[#1b202b] px-1">←</kbd>{' '}
                      Skip · <kbd className="rounded bg-[#1b202b] px-1">→</kbd> Like ·{' '}
                      <kbd className="rounded bg-[#1b202b] px-1">U</kbd> Undo
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* COMPLETED SESSION: FINAL VOTE & RANKED RESULTS STAGE */
              <div className="flex flex-1 flex-col gap-4">
                {finalResults.winner && (
                  <div className="rounded-xl border border-[#3ddc97]/60 bg-[#3ddc97]/15 p-4">
                    <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#3ddc97]">
                      <Award className="h-4 w-4" />
                      <span>Tonight&apos;s Winner</span>
                    </div>
                    <p className="mt-1.5 text-xl font-bold text-[#f7f7f2]">
                      {finalResults.winner.movie.title}{' '}
                      <span className="font-mono text-sm font-normal text-[#9da4b3]">
                        ({finalResults.winner.movie.releaseYear})
                      </span>
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#3ddc97]">
                      {finalResults.winner.voteCount} / {finalResults.eligibleMembers}{' '}
                      final votes · Voted by {finalResults.winner.voters.join(', ')}
                    </p>
                  </div>
                )}

                {finalResults.isTied && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-[#f5b942]/50 bg-[#f5b942]/10 p-3.5 text-xs text-[#ffd47a]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Top final vote tie detected</p>
                      <p className="mt-0.5 text-[#f7f7f2]/85">
                        Display order breaks ties by audience rating, critic rating,
                        then match timestamp. Switch member above and cast/change a vote
                        to declare a winner.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between font-mono text-xs text-[#9da4b3]">
                  <span>
                    Final Votes Cast:{' '}
                    <strong className="text-[#f7f7f2]">
                      {finalResults.votesCast} / {finalResults.eligibleMembers}
                    </strong>
                  </span>
                  <span>
                    Voting as:{' '}
                    <strong className="text-[#ffd47a]">
                      {activeMember.displayName}
                    </strong>
                  </span>
                </div>

                {finalResults.ranked.length === 0 ? (
                  <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[#2a303c] bg-[#0b0d12]/70 p-8 text-center">
                    <p className="text-base font-semibold text-[#f7f7f2]">
                      No unanimous matches recorded in this session.
                    </p>
                    <p className="mt-1.5 text-xs text-[#9da4b3]">
                      Reset this preset or try the Final Vote &amp; Tie-Break preset to
                      explore ranked voting immediately.
                    </p>
                    <button
                      type="button"
                      onClick={() => loadPreset('final-vote')}
                      className="mt-4 rounded-lg border border-[#f5b942]/50 bg-[#f5b942]/10 px-3.5 py-2 font-mono text-xs font-medium text-[#ffd47a] hover:bg-[#f5b942]/20"
                    >
                      Load Final Vote Preset
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {finalResults.ranked.map((entry, idx) => {
                      const activeVotedThis =
                        state.finalVotes[activeMember.id] === entry.match.id;
                      const isWinner =
                        finalResults.winner?.match.id === entry.match.id;

                      return (
                        <div
                          key={entry.match.id}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                            isWinner
                              ? 'border-[#3ddc97]/60 bg-[#3ddc97]/10'
                              : 'border-[#2a303c] bg-[#0b0d12]'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded bg-[#1b202b] px-2 py-0.5 font-mono text-xs font-bold text-[#ffd47a]">
                                #{idx + 1}
                              </span>
                              <h4 className="text-base font-bold text-[#f7f7f2]">
                                {entry.movie.title}
                              </h4>
                              <span className="font-mono text-xs text-[#9da4b3]">
                                ({entry.movie.releaseYear})
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#9da4b3]">
                              <span className="text-[#ffd47a]">
                                Audience ★ {entry.movie.audienceRating.toFixed(1)}
                              </span>
                              <span>
                                Critic ★ {entry.movie.criticRating.toFixed(1)}
                              </span>
                              <span>
                                Votes:{' '}
                                <strong className="text-[#3ddc97]">
                                  {entry.voteCount}
                                </strong>
                                {entry.voters.length > 0
                                  ? ` (${entry.voters.join(', ')})`
                                  : ''}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleFinalVote(entry.match.id)}
                            className={`shrink-0 rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold transition-colors ${
                              activeVotedThis
                                ? 'border-[#3ddc97] bg-[#3ddc97]/20 text-[#3ddc97]'
                                : 'border-[#2a303c] bg-[#141821] text-[#f7f7f2] hover:border-[#f5b942] hover:text-[#ffd47a]'
                            }`}
                          >
                            {activeVotedThis
                              ? `Voted (${activeMember.displayName})`
                              : `Vote as ${activeMember.displayName}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* RIGHT PANE: CLI / API Terminal & RustyDB State Inspector */}
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#2a303c] bg-[#141821] xl:col-span-5">
            {/* Tab Bar */}
            <div
              role="tablist"
              aria-label="Playground inspection tools"
              className="flex items-center gap-1 border-b border-[#2a303c] bg-[#0f131b] p-2"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'terminal'}
                onClick={() => setRightTab('terminal')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 font-mono text-xs font-medium transition-colors ${
                  rightTab === 'terminal'
                    ? 'border border-[#f5b942]/45 bg-[#f5b942]/15 text-[#ffd47a]'
                    : 'border border-transparent text-[#9da4b3] hover:bg-[#1b202b] hover:text-[#f7f7f2]'
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>CLI / API Terminal</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={rightTab === 'inspector'}
                onClick={() => setRightTab('inspector')}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 font-mono text-xs font-medium transition-colors ${
                  rightTab === 'inspector'
                    ? 'border border-[#58a6ff]/45 bg-[#58a6ff]/15 text-[#58a6ff]'
                    : 'border border-transparent text-[#9da4b3] hover:bg-[#1b202b] hover:text-[#f7f7f2]'
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                <span>RustyDB Inspector</span>
                <span className="rounded bg-[#0b0d12] px-1.5 py-0.5 text-[10px]">
                  {state.txLog.length}
                </span>
              </button>
            </div>

            {rightTab === 'terminal' ? (
              <div className="flex flex-1 flex-col">
                {/* Scrollable Terminal Output */}
                <div
                  ref={terminalOutputRef}
                  className="terminal-scroll h-[380px] overflow-y-auto bg-[#0b0d12] p-4 font-mono text-xs leading-relaxed"
                >
                  {terminalLines.map((line) => (
                    <div
                      key={line.id}
                      className={`whitespace-pre-wrap break-words py-0.5 ${
                        line.kind === 'prompt'
                          ? 'mt-1.5 font-semibold text-[#ffd47a]'
                          : line.kind === 'match'
                            ? 'text-[#3ddc97]'
                            : line.kind === 'warn'
                              ? 'text-[#ff5c69]'
                              : 'text-[#f7f7f2]/85'
                      }`}
                    >
                      {line.text}
                    </div>
                  ))}
                </div>

                {/* Quick Clickable Hint Chips */}
                <div className="flex flex-wrap gap-1.5 border-t border-[#2a303c] bg-[#0f131b] px-3 py-2.5">
                  {TERMINAL_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => executeTerminalCommand(chip)}
                      className="rounded-md border border-[#2a303c] bg-[#141821] px-2 py-1 font-mono text-[11px] text-[#9da4b3] transition-colors hover:border-[#f5b942]/60 hover:text-[#ffd47a]"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Command Prompt Input (NO autoFocus!) */}
                <div className="flex items-center gap-2 border-t border-[#2a303c] bg-[#0b0d12] px-3.5 py-3">
                  <span
                    aria-hidden="true"
                    className="select-none font-mono text-xs font-bold text-[#3ddc97]"
                  >
                    $
                  </span>
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    onKeyDown={handleTerminalKeyDown}
                    placeholder="Type a command (help, like, peers like, undo, status)…"
                    aria-label="Matcharr simulator command input"
                    className="w-full bg-transparent font-mono text-xs text-[#f7f7f2] placeholder-[#9da4b3]/50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => executeTerminalCommand(commandInput)}
                    className="shrink-0 rounded-md bg-[#f5b942] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#0b0d12] transition-colors hover:bg-[#ffd47a]"
                  >
                    Run
                  </button>
                </div>
              </div>
            ) : (
              /* RUSTYDB STATE INSPECTOR TAB */
              <div className="terminal-scroll h-[474px] space-y-4 overflow-y-auto bg-[#0b0d12] p-4 font-mono text-xs">
                {/* session_members */}
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#58a6ff]">
                    session_members (frozen eligible set · {eligibleCount})
                  </h4>
                  <div className="mt-2 space-y-1">
                    {state.members.map((member) => {
                      const count = state.swipes.filter(
                        (s) => s.participantId === member.id,
                      ).length;
                      return (
                        <div
                          key={member.id}
                          className="flex items-center justify-between rounded border border-[#2a303c] bg-[#141821] px-2.5 py-1.5"
                        >
                          <span className="text-[#f7f7f2]">
                            {member.displayName}{' '}
                            <span className="text-[#9da4b3]">({member.role})</span>
                          </span>
                          <span className="text-[#3ddc97]">
                            eligible · {count}/{state.pool.length} swiped
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* matches */}
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#3ddc97]">
                    matches ({state.matches.length})
                  </h4>
                  {state.matches.length === 0 ? (
                    <p className="mt-1.5 text-[#9da4b3]">
                      0 rows — requires unanimous likes and 0 skips.
                    </p>
                  ) : (
                    <div className="mt-2 space-y-1">
                      {state.matches.map((match) => (
                        <div
                          key={match.id}
                          className="rounded border border-[#3ddc97]/35 bg-[#3ddc97]/10 px-2.5 py-1.5 text-[#3ddc97]"
                        >
                          <div className="font-semibold">
                            {movieTitleById.get(match.movieId) ?? match.movieId}
                          </div>
                          <div className="text-[11px] text-[#f7f7f2]/80">
                            liked_by: [{match.likedBy.join(', ')}]
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* swipes */}
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#ffd47a]">
                    swipes ({state.swipes.length})
                  </h4>
                  {state.swipes.length === 0 ? (
                    <p className="mt-1.5 text-[#9da4b3]">0 rows recorded yet.</p>
                  ) : (
                    <div className="mt-2 space-y-1">
                      {[...state.swipes].reverse().slice(0, 12).map((swipe) => (
                        <div
                          key={swipe.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#2a303c] bg-[#141821] px-2.5 py-1.5"
                        >
                          <div>
                            <span className="text-[#f7f7f2]">
                              {memberNameById.get(swipe.participantId) ??
                                swipe.participantId}
                            </span>
                            <span className="text-[#9da4b3]"> → </span>
                            <span className="text-[#f7f7f2]/90">
                              {movieTitleById.get(swipe.movieId) ?? swipe.movieId}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={
                                swipe.decision === 'like'
                                  ? 'text-[#3ddc97]'
                                  : 'text-[#ff5c69]'
                              }
                            >
                              {swipe.decision.toUpperCase()}
                            </span>
                            <span className="text-[10px] text-[#9da4b3]">
                              {truncateKey(swipe.idempotencyKey)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* finish & final votes */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded border border-[#2a303c] bg-[#141821] p-2.5">
                    <div className="text-[10px] uppercase text-[#9da4b3]">
                      session_finish_votes
                    </div>
                    <div className="mt-1 text-[#f7f7f2]">
                      {state.finishVotes.length > 0
                        ? state.finishVotes
                            .map((id) => memberNameById.get(id) ?? id)
                            .join(', ')
                        : 'none'}
                    </div>
                  </div>
                  <div className="rounded border border-[#2a303c] bg-[#141821] p-2.5">
                    <div className="text-[10px] uppercase text-[#9da4b3]">
                      session_final_votes
                    </div>
                    <div className="mt-1 text-[#f7f7f2]">
                      {Object.keys(state.finalVotes).length > 0
                        ? Object.entries(state.finalVotes)
                            .map(
                              ([memberId, mId]) =>
                                `${memberNameById.get(memberId) ?? memberId}→${mId.replace('match-mov-', '')}`,
                            )
                            .join(', ')
                        : 'none'}
                    </div>
                  </div>
                </div>

                {/* Transaction Log */}
                <div>
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#58a6ff]">
                    RustyDB Transaction Log ({state.txLog.length})
                  </h4>
                  <div className="mt-2 space-y-1">
                    {[...state.txLog].reverse().slice(0, 24).map((entry) => (
                      <div
                        key={entry.id}
                        className={`rounded border px-2.5 py-1 text-[11px] leading-relaxed ${
                          entry.level === 'match'
                            ? 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                            : entry.level === 'warn'
                              ? 'border-[#ff5c69]/40 bg-[#ff5c69]/10 text-[#ff5c69]'
                              : entry.level === 'tx'
                                ? 'border-[#58a6ff]/25 bg-[#141821] text-[#58a6ff]'
                                : 'border-[#2a303c] bg-[#141821] text-[#9da4b3]'
                        }`}
                      >
                        <span className="mr-2 opacity-60">[{entry.timestamp}]</span>
                        <span>{entry.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
