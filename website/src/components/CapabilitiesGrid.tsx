import {
  ArrowUpRight,
  Database,
  Film,
  Lock,
  QrCode,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { CAPABILITIES } from '../data/matcharrData';
import { REPO_URL } from '../lib/release';
import type { CapabilityCard } from '../types';

function getAccentTheme(accent: CapabilityCard['accent']) {
  switch (accent) {
    case 'match':
      return {
        eyebrow: 'border-[#3ddc97]/35 bg-[#3ddc97]/10 text-[#3ddc97]',
        bullet: 'text-[#3ddc97]',
        borderHover: 'hover:border-[#3ddc97]/45',
      };
    case 'wire':
      return {
        eyebrow: 'border-[#58a6ff]/35 bg-[#58a6ff]/10 text-[#58a6ff]',
        bullet: 'text-[#58a6ff]',
        borderHover: 'hover:border-[#58a6ff]/45',
      };
    case 'skip':
      return {
        eyebrow: 'border-[#ff5c69]/35 bg-[#ff5c69]/10 text-[#ff5c69]',
        bullet: 'text-[#ff5c69]',
        borderHover: 'hover:border-[#ff5c69]/45',
      };
    default:
      return {
        eyebrow: 'border-[#f5b942]/35 bg-[#f5b942]/10 text-[#ffd47a]',
        bullet: 'text-[#f5b942]',
        borderHover: 'hover:border-[#f5b942]/45',
      };
  }
}

function renderCardIcon(id: string) {
  switch (id) {
    case 'unanimous-consensus':
      return <Sparkles className="h-4 w-4 text-[#3ddc97]" />;
    case 'rustydb-wire-protocol':
      return <Database className="h-4 w-4 text-[#58a6ff]" />;
    case 'dual-media-sync-proxy':
      return <Film className="h-4 w-4 text-[#f5b942]" />;
    case 'lobbies-weighted-mix':
      return <Sliders className="h-4 w-4 text-[#f5b942]" />;
    case 'zero-account-identity':
      return <QrCode className="h-4 w-4 text-[#3ddc97]" />;
    default:
      return <Lock className="h-4 w-4 text-[#ff5c69]" />;
  }
}

// Asymmetric 12-column bento spans summing cleanly to 12 per row (7+5, 5+7, 6+6)
const BENTO_SPANS = [
  'lg:col-span-7',
  'lg:col-span-5',
  'lg:col-span-5',
  'lg:col-span-7',
  'lg:col-span-6',
  'lg:col-span-6',
];

export function CapabilitiesGrid() {
  return (
    <section
      id="capabilities"
      className="scroll-mt-20 border-b border-[#2a303c]/80 py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#f5b942]">
            Core Capabilities
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-[#f7f7f2] sm:text-4xl">
            Engineered for fast living-room consensus, not bloated SaaS stacks.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[#9da4b3]">
            Every room action—from weighted pool freezing to unanimous swipe matching
            and authenticated artwork streaming—is implemented directly in auditable
            Python and RustyDB SQL.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {CAPABILITIES.map((cap, index) => {
            const theme = getAccentTheme(cap.accent);
            const colSpan = BENTO_SPANS[index] ?? 'lg:col-span-6';

            return (
              <article
                key={cap.id}
                className={`group flex flex-col justify-between rounded-2xl border border-[#2a303c] bg-[#141821] p-6 transition-colors ${theme.borderHover} ${colSpan} ${
                  cap.featured
                    ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(61,220,151,0.08),transparent_55%),#141821]'
                    : ''
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider ${theme.eyebrow}`}
                    >
                      {renderCardIcon(cap.id)}
                      <span>{cap.eyebrow}</span>
                    </span>
                    {cap.featured && (
                      <span className="rounded-full border border-[#2a303c] bg-[#1b202b] px-2.5 py-0.5 font-mono text-[11px] text-[#9da4b3]">
                        Serializable Tx
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-xl font-bold tracking-tight text-[#f7f7f2]">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#9da4b3]">
                    {cap.description}
                  </p>

                  <ul className="mt-5 space-y-2.5 border-t border-[#2a303c]/80 pt-4">
                    {cap.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 font-mono text-xs leading-relaxed text-[#f7f7f2]/90"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 shrink-0 font-bold ${theme.bullet}`}
                        >
                          &gt;
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-[#2a303c]/60 pt-4">
                  <span className="font-mono text-[11px] text-[#9da4b3]">
                    Source implementation
                  </span>
                  <a
                    href={`${REPO_URL}/blob/main/${cap.sourcePath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#ffd47a] transition-colors hover:text-[#f5b942]"
                  >
                    <span>{cap.sourcePath}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
