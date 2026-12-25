import { useState } from 'react';
import { Download, ExternalLink, Github, Menu, X } from 'lucide-react';
import { useRelease } from '../context/ReleaseContext';
import { REPO_URL } from '../lib/release';
import { Logo } from './Logo';

const NAV_LINKS = [
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Live Demo', href: '#demo' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Specs', href: '#specs' },
  { label: 'Quick Start', href: '#quickstart' },
  { label: 'Reference', href: '#reference' },
] as const;

export function Navbar() {
  const release = useRelease();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#2a303c]/80 bg-[#0b0d12]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <a
            href="#top"
            className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942]"
            aria-label="Matcharr home"
          >
            <Logo
              size={34}
              className="shrink-0 transition-transform duration-200 group-hover:scale-105"
            />
            <span className="text-lg font-bold tracking-tight text-[#f7f7f2]">
              Matcharr
            </span>
          </a>

          <a
            href={release.releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={`${release.name} (${release.publishedAt})`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f5b942]/35 bg-[#f5b942]/10 px-2.5 py-0.5 font-mono text-xs font-medium text-[#ffd47a] transition-colors hover:border-[#f5b942]/60 hover:bg-[#f5b942]/20"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#3ddc97]" />
            <span>{release.version}</span>
          </a>
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#9da4b3] transition-colors hover:bg-[#1b202b] hover:text-[#f7f7f2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b942]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 sm:flex">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a303c] bg-[#141821] px-3 py-1.5 text-sm font-medium text-[#f7f7f2] transition-colors hover:border-[#9da4b3]/50 hover:bg-[#1b202b]"
          >
            <Github className="h-4 w-4 text-[#9da4b3]" />
            <span>GitHub</span>
          </a>
          <a
            href={release.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#f5b942] px-3.5 py-1.5 text-sm font-semibold text-[#0b0d12] transition-colors hover:bg-[#ffd47a]"
          >
            <Download className="h-4 w-4" />
            <span>Download</span>
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#2a303c] bg-[#141821] text-[#f7f7f2] transition-colors hover:border-[#9da4b3]/50 lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#2a303c] bg-[#0b0d12]/95 px-4 pb-5 pt-3 backdrop-blur-md lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#f7f7f2] transition-colors hover:bg-[#1b202b]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#2a303c] pt-4 sm:hidden">
            <a
              href={release.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#f5b942] px-4 py-2.5 text-sm font-semibold text-[#0b0d12]"
            >
              <Download className="h-4 w-4" />
              <span>Download {release.version}</span>
            </a>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#2a303c] bg-[#141821] px-4 py-2.5 text-sm font-medium text-[#f7f7f2]"
            >
              <Github className="h-4 w-4 text-[#9da4b3]" />
              <span>View on GitHub</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#9da4b3]" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
