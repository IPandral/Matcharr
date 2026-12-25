import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  Rocket,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { useRelease } from '../context/ReleaseContext';
import {
  API_ENDPOINTS_DATA,
  CLI_AND_SCHEMA_DATA,
  ENV_VARS_DATA,
  LIMITATIONS_AND_ROADMAP,
  QUICKSTART_TABS,
} from '../data/matcharrData';
import { REPO_URL } from '../lib/release';

type ReferenceTabId = 'env' | 'api' | 'cli' | 'roadmap';

const ENV_CATEGORIES = [
  'All',
  'Core',
  'RustyDB',
  'Plex',
  'Jellyfin',
  'Matching & Polling',
  'Docker',
] as const;

const API_GROUPS = ['All', 'JSON API', 'Web & Rooms', 'Media & Health'] as const;
const CLI_KINDS = ['All', 'CLI', 'Script', 'Migration'] as const;
const ROADMAP_CATS = ['All', 'Limitation', 'Roadmap'] as const;

function getReleaseSourceLabel(source: 'env' | 'github-api' | 'fallback'): string {
  switch (source) {
    case 'github-api':
      return 'Synced via GitHub Releases API';
    case 'env':
      return 'Build-Time Release Metadata';
    default:
      return 'Snapshot Fallback';
  }
}

export function QuickStartAndDocs() {
  const release = useRelease();
  const [activeQuickStartId, setActiveQuickStartId] = useState<string>(
    QUICKSTART_TABS[0].id,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [refTab, setRefTab] = useState<ReferenceTabId>('env');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subFilter, setSubFilter] = useState<string>('All');

  const activeQuickStart =
    QUICKSTART_TABS.find((tab) => tab.id === activeQuickStartId) ?? QUICKSTART_TABS[0];

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredEnv = useMemo(() => {
    return ENV_VARS_DATA.filter((item) => {
      if (subFilter !== 'All' && item.category !== subFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        item.defaultValue.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [subFilter, normalizedQuery]);

  const filteredApi = useMemo(() => {
    return API_ENDPOINTS_DATA.filter((item) => {
      if (subFilter !== 'All' && item.group !== subFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        item.path.toLowerCase().includes(normalizedQuery) ||
        item.method.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.contract.toLowerCase().includes(normalizedQuery) ||
        item.auth.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [subFilter, normalizedQuery]);

  const filteredCli = useMemo(() => {
    return CLI_AND_SCHEMA_DATA.filter((item) => {
      if (subFilter !== 'All' && item.kind !== subFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.target.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery) ||
        item.details.some((d) => d.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [subFilter, normalizedQuery]);

  const filteredRoadmap = useMemo(() => {
    return LIMITATIONS_AND_ROADMAP.filter((item) => {
      if (subFilter !== 'All' && item.category !== subFilter) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.detail.toLowerCase().includes(normalizedQuery) ||
        item.sourcePath.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [subFilter, normalizedQuery]);

  const activeCategoryPills: readonly string[] =
    refTab === 'env'
      ? ENV_CATEGORIES
      : refTab === 'api'
        ? API_GROUPS
        : refTab === 'cli'
          ? CLI_KINDS
          : ROADMAP_CATS;

  const activeMatchCount =
    refTab === 'env'
      ? filteredEnv.length
      : refTab === 'api'
        ? filteredApi.length
        : refTab === 'cli'
          ? filteredCli.length
          : filteredRoadmap.length;

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const switchRefTab = (next: ReferenceTabId) => {
    setRefTab(next);
    setSubFilter('All');
  };

  return (
    <div className="border-b border-[#2a303c]/80">
      {/* MULTI-STACK QUICK START */}
      <section
        id="quickstart"
        className="scroll-mt-20 border-b border-[#2a303c]/80 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#f5b942]">
              <Rocket className="h-3.5 w-3.5" />
              <span>Multi-Stack Quick Start</span>
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
              From zero to swiping in under three minutes.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
              Deploy the hardened Docker Compose stack with digest-pinned RustyDB TLS,
              wire up Plex or Jellyfin, or boot locally on Python 3.15.
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-[#2a303c] bg-[#141821]">
            {/* Stack Tabs */}
            <div
              role="tablist"
              aria-label="Quick start guides"
              className="flex flex-wrap gap-1.5 border-b border-[#2a303c] bg-[#0f131b] p-3"
            >
              {QUICKSTART_TABS.map((tab) => {
                const selected = tab.id === activeQuickStart.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveQuickStartId(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-[#f5b942] bg-[#f5b942]/15 text-[#ffd47a]'
                        : 'border-[#2a303c] bg-[#141821] text-[#9da4b3] hover:text-[#f7f7f2]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                        selected
                          ? 'bg-[#f5b942]/20 text-[#ffd47a]'
                          : 'bg-[#1b202b] text-[#9da4b3]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="p-6">
              <p className="text-sm leading-relaxed text-[#9da4b3]">
                {activeQuickStart.summary}
              </p>

              <div className="mt-6 space-y-5">
                {activeQuickStart.steps.map((step, index) => {
                  const copyKey = `${activeQuickStart.id}-step-${index}`;
                  return (
                    <div
                      key={step.title}
                      className="rounded-xl border border-[#2a303c] bg-[#0b0d12] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-[#f7f7f2]">
                            {step.title}
                          </h3>
                          {step.note && (
                            <p className="mt-1 text-xs leading-relaxed text-[#9da4b3]">
                              {step.note}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(copyKey, step.code)}
                          aria-label={`Copy commands for ${step.title}`}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#2a303c] bg-[#141821] px-2.5 py-1 font-mono text-xs text-[#f7f7f2] transition-colors hover:border-[#f5b942]/60 hover:text-[#ffd47a]"
                        >
                          {copiedId === copyKey ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#3ddc97]" />
                              <span className="text-[#3ddc97]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5 text-[#9da4b3]" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <pre className="terminal-scroll mt-3 overflow-x-auto rounded-lg border border-[#2a303c]/80 bg-[#141821]/80 p-3.5 font-mono text-xs leading-relaxed text-[#ffd47a]">
                        <code>{step.code}</code>
                      </pre>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SEARCHABLE REFERENCE DOCS + LATEST RELEASE BANNER */}
      <section id="reference" className="scroll-mt-20 bg-[#0d1017] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#58a6ff]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Technical Reference</span>
              </p>
              <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
                Configuration, API routes, RustyDB schema &amp; roadmap.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
                Filter every environment variable, REST/HTML endpoint, Flask CLI task,
                SQL migration, and known limitation directly from Matcharr&apos;s source
                tree.
              </p>
            </div>

            {/* Live Search Box (NO autoFocus!) */}
            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9da4b3]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search env vars, routes, tables…"
                aria-label="Search Matcharr technical reference"
                className="w-full rounded-xl border border-[#2a303c] bg-[#141821] py-2.5 pl-10 pr-9 font-mono text-xs text-[#f7f7f2] placeholder-[#9da4b3]/60 focus:border-[#f5b942] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#9da4b3] hover:text-[#f7f7f2]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Reference Tabs & Sub-Category Filters */}
          <div className="mt-8 rounded-2xl border border-[#2a303c] bg-[#141821]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a303c] bg-[#0f131b] p-3">
              <div
                role="tablist"
                aria-label="Reference sections"
                className="flex flex-wrap gap-1.5"
              >
                {(
                  [
                    {
                      id: 'env',
                      label: `Environment Variables (${ENV_VARS_DATA.length})`,
                    },
                    {
                      id: 'api',
                      label: `API & Web Routes (${API_ENDPOINTS_DATA.length})`,
                    },
                    {
                      id: 'cli',
                      label: `CLI & RustyDB Schema (${CLI_AND_SCHEMA_DATA.length})`,
                    },
                    {
                      id: 'roadmap',
                      label: `Limitations & Roadmap (${LIMITATIONS_AND_ROADMAP.length})`,
                    },
                  ] as const
                ).map((tab) => {
                  const selected = refTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => switchRefTab(tab.id)}
                      className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#f5b942] bg-[#f5b942]/15 text-[#ffd47a]'
                          : 'border-transparent text-[#9da4b3] hover:bg-[#1b202b] hover:text-[#f7f7f2]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-xs text-[#9da4b3]">
                Showing <strong className="text-[#f7f7f2]">{activeMatchCount}</strong>{' '}
                {activeMatchCount === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#2a303c] px-4 py-3">
              {activeCategoryPills.map((pill) => {
                const active = subFilter === pill;
                return (
                  <button
                    key={pill}
                    type="button"
                    onClick={() => setSubFilter(pill)}
                    className={`rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-[#58a6ff] bg-[#58a6ff]/15 text-[#58a6ff]'
                        : 'border-[#2a303c] bg-[#0b0d12] text-[#9da4b3] hover:text-[#f7f7f2]'
                    }`}
                  >
                    {pill}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div className="p-4 sm:p-6">
              {activeMatchCount === 0 ? (
                <div className="rounded-xl border border-dashed border-[#2a303c] bg-[#0b0d12] p-8 text-center">
                  <p className="font-mono text-sm text-[#f7f7f2]">
                    No reference entries match &ldquo;{searchQuery}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSubFilter('All');
                    }}
                    className="mt-3 rounded-lg border border-[#2a303c] bg-[#141821] px-3 py-1.5 font-mono text-xs text-[#ffd47a] hover:border-[#f5b942]"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : refTab === 'env' ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[#2a303c] font-mono text-[11px] uppercase tracking-wider text-[#9da4b3]">
                        <th className="pb-3 pr-4">Variable</th>
                        <th className="pb-3 pr-4">Default</th>
                        <th className="pb-3 pr-4">Scope</th>
                        <th className="pb-3">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a303c]/70 text-xs">
                      {filteredEnv.map((env) => (
                        <tr key={env.name} className="align-top hover:bg-[#1b202b]/40">
                          <td className="py-3 pr-4 font-mono font-semibold text-[#ffd47a]">
                            {env.name}
                          </td>
                          <td className="py-3 pr-4 font-mono text-[#58a6ff]">
                            {env.defaultValue}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] ${
                                env.required === 'Required'
                                  ? 'border-[#ff5c69]/40 bg-[#ff5c69]/10 text-[#ff5c69]'
                                  : env.required === 'Plex' ||
                                      env.required === 'Jellyfin'
                                    ? 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                                    : 'border-[#2a303c] bg-[#0b0d12] text-[#9da4b3]'
                              }`}
                            >
                              {env.required} · {env.category}
                            </span>
                          </td>
                          <td className="py-3 leading-relaxed text-[#9da4b3]">
                            {env.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : refTab === 'api' ? (
                <div className="space-y-3">
                  {filteredApi.map((ep) => (
                    <div
                      key={`${ep.method}-${ep.path}`}
                      className="rounded-xl border border-[#2a303c] bg-[#0b0d12] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                          <span
                            className={`rounded px-2 py-0.5 font-bold ${
                              ep.method === 'POST'
                                ? 'bg-[#f5b942]/15 text-[#ffd47a]'
                                : ep.method === 'GET'
                                  ? 'bg-[#3ddc97]/15 text-[#3ddc97]'
                                  : 'bg-[#58a6ff]/15 text-[#58a6ff]'
                            }`}
                          >
                            {ep.method}
                          </span>
                          <code className="font-semibold text-[#f7f7f2]">{ep.path}</code>
                        </div>
                        <span className="rounded border border-[#2a303c] bg-[#141821] px-2 py-0.5 font-mono text-[10px] text-[#9da4b3]">
                          {ep.group} · {ep.auth}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#9da4b3]">
                        {ep.description}
                      </p>
                      <p className="mt-2 rounded-lg border border-[#2a303c]/70 bg-[#141821] px-3 py-1.5 font-mono text-[11px] text-[#58a6ff]">
                        {ep.contract}
                      </p>
                    </div>
                  ))}
                </div>
              ) : refTab === 'cli' ? (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {filteredCli.map((entry) => (
                    <article
                      key={entry.name}
                      className="rounded-xl border border-[#2a303c] bg-[#0b0d12] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                            entry.kind === 'Migration'
                              ? 'border-[#58a6ff]/40 bg-[#58a6ff]/10 text-[#58a6ff]'
                              : entry.kind === 'Script'
                                ? 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                                : 'border-[#f5b942]/40 bg-[#f5b942]/10 text-[#ffd47a]'
                          }`}
                        >
                          {entry.kind}
                        </span>
                        <span className="font-mono text-[11px] text-[#9da4b3]">
                          {entry.target}
                        </span>
                      </div>
                      <h4 className="mt-2.5 font-mono text-sm font-bold text-[#f7f7f2]">
                        {entry.name}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#9da4b3]">
                        {entry.description}
                      </p>
                      <ul className="mt-3 space-y-1.5 border-t border-[#2a303c]/70 pt-3 font-mono text-[11px] text-[#f7f7f2]/85">
                        {entry.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-2">
                            <span className="text-[#f5b942]">›</span>
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {filteredRoadmap.map((item) => (
                    <article
                      key={item.title}
                      className="flex flex-col justify-between rounded-xl border border-[#2a303c] bg-[#0b0d12] p-4"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                              item.category === 'Limitation'
                                ? 'border-[#ff5c69]/40 bg-[#ff5c69]/10 text-[#ff5c69]'
                                : 'border-[#3ddc97]/40 bg-[#3ddc97]/10 text-[#3ddc97]'
                            }`}
                          >
                            {item.category}
                          </span>
                          <a
                            href={`${REPO_URL}/blob/main/${item.sourcePath}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#ffd47a] hover:text-[#f5b942]"
                          >
                            <span>{item.sourcePath}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        </div>
                        <h4 className="mt-2.5 text-sm font-bold text-[#f7f7f2]">
                          {item.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#9da4b3]">
                          {item.detail}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* LATEST RELEASE BANNER */}
          <div className="mt-12 rounded-2xl border border-[#f5b942]/35 bg-[radial-gradient(ellipse_at_left,rgba(245,185,66,0.12),transparent_55%),#141821] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3ddc97]/40 bg-[#3ddc97]/10 px-2.5 py-0.5 text-[#3ddc97]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc97]" />
                    {getReleaseSourceLabel(release.source)}
                  </span>
                  <span className="text-[#9da4b3]">
                    Published {release.publishedAt}
                  </span>
                </div>

                <h3 className="text-2xl font-bold tracking-tight text-[#f7f7f2]">
                  {release.name}{' '}
                  <span className="font-mono text-lg text-[#f5b942]">
                    ({release.version})
                  </span>
                </h3>
                <p className="max-w-2xl text-sm text-[#9da4b3]">
                  Ready for self-hosted Docker Compose or Python 3.15 deployments with
                  multi-arch Matcharr images and verified RustyDB TLS wire support.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={release.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#f5b942] px-5 py-3 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#ffd47a]"
                >
                  <Download className="h-4 w-4" />
                  <span>Download {release.version}</span>
                </a>
                <a
                  href={release.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a303c] bg-[#0b0d12] px-4 py-3 text-sm font-medium text-[#f7f7f2] transition-colors hover:border-[#f5b942]/60"
                >
                  <Tag className="h-4 w-4 text-[#f5b942]" />
                  <span>Release Notes</span>
                </a>
                <a
                  href={release.allReleasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a303c] bg-[#0b0d12] px-4 py-3 text-sm font-medium text-[#9da4b3] transition-colors hover:border-[#9da4b3]/50 hover:text-[#f7f7f2]"
                >
                  <span>All Releases</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
