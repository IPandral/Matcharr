import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Database,
  FlaskConical,
  Scale,
  Terminal,
} from 'lucide-react';
import { TEST_SUITE_DATA, TRADEOFFS_DATA } from '../data/matcharrData';
import { REPO_URL } from '../lib/release';
import type { TestSuiteItem, TradeoffItem } from '../types';

type SuiteFilter = 'all' | TestSuiteItem['category'];
type SuiteSort = 'count' | 'name' | 'category';
type TradeoffFilter = 'all' | TradeoffItem['category'];

const RUN_COMMANDS = [
  {
    id: 'pytest-unit',
    label: 'Python Unit Suite (54 tests)',
    cmd: 'pytest',
  },
  {
    id: 'js-unit',
    label: 'JavaScript UI Logic Suite (8 tests)',
    cmd: 'npm test',
  },
  {
    id: 'rustydb-int',
    label: 'Live RustyDB TLS Integration (7 tests)',
    cmd: 'MATCHARR_RUSTYDB_INTEGRATION=1 pytest -m integration',
  },
] as const;

export function MetricsAndTradeoffs() {
  const [suiteFilter, setSuiteFilter] = useState<SuiteFilter>('all');
  const [suiteSort, setSuiteSort] = useState<SuiteSort>('count');
  const [tradeoffFilter, setTradeoffFilter] = useState<TradeoffFilter>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const totals = useMemo(() => {
    const all = TEST_SUITE_DATA.reduce((sum, item) => sum + item.testCount, 0);
    const pythonUnit = TEST_SUITE_DATA.filter(
      (item) => item.category === 'python-unit',
    ).reduce((sum, item) => sum + item.testCount, 0);
    const integration = TEST_SUITE_DATA.filter(
      (item) => item.category === 'rustydb-integration',
    ).reduce((sum, item) => sum + item.testCount, 0);
    const jsUnit = TEST_SUITE_DATA.filter((item) => item.category === 'js-unit').reduce(
      (sum, item) => sum + item.testCount,
      0,
    );
    const maxCount = Math.max(...TEST_SUITE_DATA.map((item) => item.testCount), 1);
    return { all, pythonUnit, integration, jsUnit, maxCount };
  }, []);

  const filteredSuites = useMemo(() => {
    const list =
      suiteFilter === 'all'
        ? [...TEST_SUITE_DATA]
        : TEST_SUITE_DATA.filter((item) => item.category === suiteFilter);

    list.sort((a, b) => {
      if (suiteSort === 'count') {
        if (b.testCount !== a.testCount) {
          return b.testCount - a.testCount;
        }
        return a.file.localeCompare(b.file);
      }
      if (suiteSort === 'name') {
        return a.file.localeCompare(b.file);
      }
      if (a.category !== b.category) {
        return a.category.localeCompare(b.category);
      }
      return b.testCount - a.testCount;
    });
    return list;
  }, [suiteFilter, suiteSort]);

  const filteredTradeoffs = useMemo(() => {
    if (tradeoffFilter === 'all') {
      return TRADEOFFS_DATA;
    }
    return TRADEOFFS_DATA.filter((item) => item.category === tradeoffFilter);
  }, [tradeoffFilter]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section
      id="specs"
      className="scroll-mt-20 border-b border-[#2a303c]/80 bg-[#0d1017] py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#f5b942]">
            Verification &amp; Engineering Trade-offs
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
            Verified test coverage and honest architectural constraints.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
            Matcharr ships no synthetic benchmark CSVs; all metrics below come directly
            from the repository&apos;s automated test suites and configuration defaults.
          </p>
        </div>

        {/* PART A: VERIFIED AUTOMATED TEST MATRIX */}
        <div className="mt-10 rounded-2xl border border-[#2a303c] bg-[#141821] p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-[#2a303c] pb-5 lg:flex-row lg:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#3ddc97]/35 bg-[#3ddc97]/10">
                <FlaskConical className="h-5 w-5 text-[#3ddc97]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#f7f7f2]">
                  Verified Automated Test Matrix ({totals.all} Tests)
                </h3>
                <p className="font-mono text-xs text-[#9da4b3]">
                  {TEST_SUITE_DATA.length} test files across pytest and Node.js native
                  test runner
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 font-mono text-xs text-[#9da4b3]">
                <span>Sort:</span>
                <select
                  value={suiteSort}
                  onChange={(e) => setSuiteSort(e.target.value as SuiteSort)}
                  className="rounded-lg border border-[#2a303c] bg-[#0b0d12] px-2.5 py-1.5 font-mono text-xs text-[#f7f7f2] focus:border-[#f5b942] focus:outline-none"
                >
                  <option value="count">Test Count</option>
                  <option value="name">Suite Name</option>
                  <option value="category">Category</option>
                </select>
              </label>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `All (${totals.all})` },
                { id: 'python-unit', label: `Python Unit (${totals.pythonUnit})` },
                {
                  id: 'rustydb-integration',
                  label: `RustyDB Integration (${totals.integration})`,
                },
                { id: 'js-unit', label: `JavaScript UI (${totals.jsUnit})` },
              ] as const
            ).map((pill) => {
              const active = suiteFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSuiteFilter(pill.id)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#f5b942] bg-[#f5b942]/15 text-[#ffd47a]'
                      : 'border-[#2a303c] bg-[#0b0d12] text-[#9da4b3] hover:text-[#f7f7f2]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Proportional Horizontal Bar Visualization */}
          <div className="mt-5 space-y-3">
            {filteredSuites.map((suite) => {
              const barPct = Math.max(
                8,
                Math.round((suite.testCount / totals.maxCount) * 100),
              );
              const barColor =
                suite.category === 'rustydb-integration'
                  ? 'bg-[#58a6ff]'
                  : suite.category === 'js-unit'
                    ? 'bg-[#f5b942]'
                    : 'bg-[#3ddc97]';

              return (
                <div
                  key={suite.id}
                  className="rounded-xl border border-[#2a303c] bg-[#0b0d12] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`${REPO_URL}/blob/main/${suite.file}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#f7f7f2] transition-colors hover:text-[#ffd47a]"
                      >
                        <span>{suite.file}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-[#9da4b3]" />
                      </a>

                      <span className="rounded border border-[#2a303c] bg-[#141821] px-2 py-0.5 font-mono text-[10px] text-[#9da4b3]">
                        {suite.runner}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] ${
                          suite.requiresLiveDb
                            ? 'border-[#58a6ff]/40 bg-[#58a6ff]/10 text-[#58a6ff]'
                            : 'border-[#3ddc97]/35 bg-[#3ddc97]/10 text-[#3ddc97]'
                        }`}
                      >
                        <Database className="h-3 w-3" />
                        <span>
                          {suite.requiresLiveDb
                            ? 'Live RustyDB TLS Required'
                            : 'In-Memory Fake'}
                        </span>
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-[#ffd47a]">
                        {suite.testCount} {suite.testCount === 1 ? 'test' : 'tests'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(suite.id, suite.command)}
                        title={suite.command}
                        aria-label={`Copy command for ${suite.file}`}
                        className="inline-flex items-center gap-1 rounded border border-[#2a303c] bg-[#141821] px-2 py-1 font-mono text-[10px] text-[#9da4b3] transition-colors hover:border-[#f5b942]/50 hover:text-[#f7f7f2]"
                      >
                        {copiedKey === suite.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#3ddc97]" />
                            <span className="text-[#3ddc97]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Cmd</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Proportional Count Bar */}
                  <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#141821]">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-[#9da4b3]">
                    {suite.coverageFocus}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Reproducible Run Commands Disclosure */}
          <div className="mt-6 rounded-xl border border-[#2a303c] bg-[#0f131b] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold text-[#f7f7f2]">
                <Terminal className="h-4 w-4 text-[#f5b942]" />
                <span>Reproducible Test Commands</span>
              </div>
              <span className="font-mono text-[11px] text-[#9da4b3]">
                No synthetic benchmarks — inspect &amp; run directly
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
              {RUN_COMMANDS.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-[#2a303c] bg-[#0b0d12] p-3"
                >
                  <span className="font-mono text-[11px] text-[#9da4b3]">
                    {item.label}
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-xs text-[#ffd47a]">
                      {item.cmd}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, item.cmd)}
                      aria-label={`Copy ${item.label} command`}
                      className="shrink-0 rounded border border-[#2a303c] bg-[#141821] px-2 py-1 font-mono text-[10px] text-[#f7f7f2] hover:border-[#f5b942]/60"
                    >
                      {copiedKey === item.id ? (
                        <span className="text-[#3ddc97]">Copied</span>
                      ) : (
                        'Copy'
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* PART B: HONEST ENGINEERING TRADE-OFFS MATRIX */}
        <div className="mt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#f5b942]/35 bg-[#f5b942]/10">
                <Scale className="h-5 w-5 text-[#f5b942]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#f7f7f2]">
                  Honest Engineering Trade-offs
                </h3>
                <p className="text-xs text-[#9da4b3]">
                  Why each subsystem works the way it does—and what it deliberately gives
                  up.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'sync', label: 'Sync' },
                  { id: 'storage', label: 'Storage' },
                  { id: 'matching', label: 'Matching' },
                  { id: 'security', label: 'Security' },
                ] as const
              ).map((cat) => {
                const active = tradeoffFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTradeoffFilter(cat.id)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                      active
                        ? 'border-[#f5b942] bg-[#f5b942]/15 text-[#ffd47a]'
                        : 'border-[#2a303c] bg-[#141821] text-[#9da4b3] hover:text-[#f7f7f2]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredTradeoffs.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#2a303c] bg-[#141821] p-5"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-[#f7f7f2]">
                      {item.dimension}
                    </h4>
                    <span className="rounded-full border border-[#2a303c] bg-[#1b202b] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#9da4b3]">
                      {item.category}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#2a303c] bg-[#0b0d12] p-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#58a6ff]">
                      Implemented Approach
                    </span>
                    <p className="mt-1 text-xs leading-relaxed text-[#f7f7f2]">
                      {item.implementedApproach}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[#3ddc97]/25 bg-[#3ddc97]/5 p-3">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#3ddc97]">
                        Engineering Win
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-[#f7f7f2]/90">
                        {item.benefit}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#ff5c69]/25 bg-[#ff5c69]/5 p-3">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#ff5c69]">
                        Honest Trade-off
                      </span>
                      <p className="mt-1 text-xs leading-relaxed text-[#f7f7f2]/90">
                        {item.tradeoff}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end border-t border-[#2a303c]/70 pt-3">
                  <a
                    href={`${REPO_URL}/blob/main/${item.sourcePath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs text-[#ffd47a] transition-colors hover:text-[#f5b942]"
                  >
                    <span>{item.sourcePath}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
