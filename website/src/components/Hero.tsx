import { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Github,
  Play,
  Tag,
  Terminal,
} from 'lucide-react';
import { useRelease } from '../context/ReleaseContext';
import { HERO_SNIPPETS, KEY_METRICS } from '../data/matcharrData';
import { REPO_URL } from '../lib/release';
import type { KeyMetric } from '../types';

function getMetricAccentClasses(accent: KeyMetric['accent']): {
  dot: string;
  value: string;
} {
  switch (accent) {
    case 'amber':
      return { dot: 'bg-[#f5b942]', value: 'text-[#ffd47a]' };
    case 'match':
      return { dot: 'bg-[#3ddc97]', value: 'text-[#3ddc97]' };
    case 'wire':
      return { dot: 'bg-[#58a6ff]', value: 'text-[#58a6ff]' };
    default:
      return { dot: 'bg-[#f7f7f2]', value: 'text-[#f7f7f2]' };
  }
}

function renderTintedCodeLine(line: string, language: string) {
  const trimmed = line.trim();
  if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
    return <span className="text-[#9da4b3]/75 italic">{line}</span>;
  }

  if (language === 'yaml') {
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !trimmed.startsWith('-')) {
      const key = line.slice(0, colonIdx);
      const rest = line.slice(colonIdx);
      return (
        <>
          <span className="text-[#58a6ff]">{key}</span>
          <span className="text-[#f7f7f2]">{rest}</span>
        </>
      );
    }
    if (trimmed.startsWith('-')) {
      return <span className="text-[#ffd47a]">{line}</span>;
    }
  }

  if (language === 'json') {
    const match = /^(\s*)("[^"]+")(:)(.*)$/.exec(line);
    if (match) {
      const [, indent, key, colon, val] = match;
      const trimmedVal = val.trim();
      const valClass = trimmedVal.startsWith('"')
        ? 'text-[#ffd47a]'
        : trimmedVal.startsWith('true') || trimmedVal.startsWith('false')
          ? 'text-[#3ddc97]'
          : trimmedVal.startsWith('null')
            ? 'text-[#9da4b3]'
            : 'text-[#58a6ff]';
      return (
        <>
          <span>{indent}</span>
          <span className="text-[#f7f7f2]">{key}</span>
          <span className="text-[#9da4b3]">{colon}</span>
          <span className={valClass}>{val}</span>
        </>
      );
    }
  }

  if (language === 'bash') {
    if (trimmed.startsWith('flask ') || trimmed.startsWith('bash ')) {
      const firstSpace = line.indexOf(' ');
      return (
        <>
          <span className="text-[#3ddc97]">{line.slice(0, firstSpace)}</span>
          <span className="text-[#f7f7f2]">{line.slice(firstSpace)}</span>
        </>
      );
    }
  }

  return <span className="text-[#f7f7f2]">{line}</span>;
}

export function Hero() {
  const release = useRelease();
  const [activeSnippetId, setActiveSnippetId] = useState(HERO_SNIPPETS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeSnippet =
    HERO_SNIPPETS.find((snippet) => snippet.id === activeSnippetId) ?? HERO_SNIPPETS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopiedId(activeSnippet.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === activeSnippet.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#2a303c]/80 bg-tech-grid"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_22%_18%,rgba(245,185,66,0.16),transparent_52%),radial-gradient(ellipse_at_84%_28%,rgba(88,166,255,0.08),transparent_48%),linear-gradient(to_bottom,rgba(11,13,18,0.12),#0b0d12_94%)]"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8 lg:pb-20 lg:pt-20">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: Positioning & CTAs */}
          <div className="lg:col-span-6">
            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex max-w-full items-center gap-2 rounded-full border border-[#f5b942]/35 bg-[#141821]/90 px-3.5 py-1.5 text-xs font-medium text-[#ffd47a] transition-colors hover:border-[#f5b942]/70 hover:bg-[#1b202b]"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#3ddc97]" />
              <span className="truncate font-mono">
                Latest Release · {release.version} · {release.name}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#f5b942] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-[#f7f7f2] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.06]">
              Swipe together.
              <br />
              <span className="text-[#f5b942]">Match a movie.</span>
              <br />
              Start watching.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#9da4b3] sm:text-lg">
              Self-hosted movie night coordination built on{' '}
              <span className="font-medium text-[#f7f7f2]">Flask 3.1</span> and{' '}
              <span className="font-medium text-[#58a6ff]">RustyDB TLS</span> for{' '}
              <span className="font-medium text-[#f7f7f2]">Plex &amp; Jellyfin</span>.
              Share an invite code or QR, confirm readiness in a lobby, and reach
              unanimous transactional consensus—with zero user accounts or exposed media
              tokens.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={release.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#f5b942] px-5 py-3 text-sm font-semibold text-[#0b0d12] shadow-lg shadow-[#f5b942]/15 transition-colors hover:bg-[#ffd47a]"
              >
                <Download className="h-4 w-4" />
                <span>Download {release.version}</span>
              </a>

              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl border border-[#3ddc97]/45 bg-[#3ddc97]/10 px-5 py-3 text-sm font-semibold text-[#3ddc97] transition-colors hover:border-[#3ddc97] hover:bg-[#3ddc97]/20"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Try Live Demo</span>
              </a>

              <a
                href={release.allReleasesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a303c] bg-[#141821]/90 px-4 py-3 text-sm font-medium text-[#f7f7f2] transition-colors hover:border-[#9da4b3]/50 hover:bg-[#1b202b]"
              >
                <Tag className="h-4 w-4 text-[#9da4b3]" />
                <span>Releases</span>
              </a>

              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#2a303c] bg-[#141821]/90 px-4 py-3 text-sm font-medium text-[#f7f7f2] transition-colors hover:border-[#9da4b3]/50 hover:bg-[#1b202b]"
              >
                <Github className="h-4 w-4 text-[#9da4b3]" />
                <span>GitHub</span>
              </a>
            </div>
          </div>

          {/* Right Column: Interactive Multi-Interface Code/Terminal Switcher */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#2a303c] bg-[#141821]/95 shadow-2xl shadow-black/50">
              {/* Terminal Chrome & Interface Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a303c] bg-[#0f131b] px-4 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5c69]/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#f5b942]/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#3ddc97]/80" />
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-xs text-[#9da4b3]">
                    <Terminal className="h-3.5 w-3.5 text-[#f5b942]" />
                    <span className="max-w-[210px] truncate sm:max-w-[300px]">
                      {activeSnippet.filename}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#2a303c] bg-[#1b202b] px-2.5 py-1 font-mono text-xs text-[#f7f7f2] transition-colors hover:border-[#f5b942]/60 hover:text-[#ffd47a]"
                  aria-label={`Copy ${activeSnippet.label} snippet`}
                >
                  {copiedId === activeSnippet.id ? (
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

              {/* Switcher Tabs */}
              <div
                role="tablist"
                aria-label="Matcharr interface examples"
                className="flex flex-wrap gap-1 border-b border-[#2a303c] bg-[#141821] px-3 py-2"
              >
                {HERO_SNIPPETS.map((snippet) => {
                  const selected = snippet.id === activeSnippet.id;
                  return (
                    <button
                      key={snippet.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveSnippetId(snippet.id)}
                      className={`rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                        selected
                          ? 'border border-[#f5b942]/45 bg-[#f5b942]/15 text-[#ffd47a]'
                          : 'border border-transparent text-[#9da4b3] hover:bg-[#1b202b] hover:text-[#f7f7f2]'
                      }`}
                    >
                      {snippet.label}
                    </button>
                  );
                })}
              </div>

              {/* Code Viewport */}
              <div className="terminal-scroll max-h-[340px] overflow-auto bg-[#0b0d12]/80 p-4">
                <pre className="font-mono text-xs leading-relaxed sm:text-[13px]">
                  <code>
                    {activeSnippet.code.split('\n').map((line, index) => (
                      <div key={index} className="table-row">
                        <span className="table-cell select-none pr-4 text-right text-[#9da4b3]/40">
                          {index + 1}
                        </span>
                        <span className="table-cell whitespace-pre">
                          {renderTintedCodeLine(line, activeSnippet.language)}
                        </span>
                      </div>
                    ))}
                  </code>
                </pre>
              </div>

              {/* Description Footer */}
              <div className="flex items-center justify-between gap-3 border-t border-[#2a303c] bg-[#141821] px-4 py-2.5 text-xs text-[#9da4b3]">
                <p>{activeSnippet.description}</p>
                <span className="shrink-0 rounded border border-[#2a303c] bg-[#1b202b] px-2 py-0.5 font-mono text-[11px] uppercase text-[#9da4b3]">
                  {activeSnippet.language}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Verified Key-Metrics Strip */}
        <div
          aria-label="Verified system specifications"
          className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-16 lg:grid-cols-5"
        >
          {KEY_METRICS.map((metric) => {
            const accent = getMetricAccentClasses(metric.accent);
            return (
              <div
                key={metric.label}
                className="rounded-xl border border-[#2a303c] bg-[#141821]/90 p-4 transition-colors hover:border-[#2a303c]/80 hover:bg-[#1b202b]/80"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${accent.dot}`} />
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#9da4b3]">
                    {metric.label}
                  </span>
                </div>
                <p className={`mt-2 font-mono text-lg font-bold ${accent.value}`}>
                  {metric.value}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#9da4b3]">
                  {metric.detail}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
