import { ArrowUpRight, Shield } from 'lucide-react';
import { useRelease } from '../context/ReleaseContext';
import { REPO_URL } from '../lib/release';
import { Logo } from './Logo';

const CONTAINER_REGISTRY_URL =
  'https://github.com/users/IPandral/packages/container/package/matcharr';

export function Footer() {
  const release = useRelease();

  return (
    <footer className="border-t border-[#2a303c] bg-[#0b0d12]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand & Copyright */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Logo size={32} />
              <div>
                <p className="text-base font-bold tracking-tight text-[#f7f7f2]">
                  Matcharr
                </p>
                <p className="font-mono text-[11px] text-[#9da4b3]">
                  Self-Hosted Cinema Consensus
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-[#9da4b3]">
              Open-source movie matching for Plex and Jellyfin households powered by
              Flask 3.1, signed HttpOnly cookies, and RustyDB over verified TLS.
            </p>
            <p className="font-mono text-xs text-[#9da4b3]/80">
              Copyright © 2026 IPandral · MIT License
            </p>
          </div>

          {/* Column 2: Distribution & Releases */}
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#f5b942]">
              Distribution
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={release.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>Downloads ({release.version})</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={release.allReleasesUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>All Releases</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={release.releaseUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>Release Notes</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={CONTAINER_REGISTRY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>Container Registry (GHCR)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Repository & Navigation */}
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#f5b942]">
              Project
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>GitHub Repository</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={`${REPO_URL}/blob/main/LICENSE`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>MIT License</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={`${REPO_URL}/issues`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>Issues &amp; Bug Reports</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href="#reference"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>API &amp; Env Reference</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Security */}
          <div>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#3ddc97]">
              Security &amp; Trust
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={`${REPO_URL}/blob/main/SECURITY.md`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <Shield className="h-3.5 w-3.5 text-[#3ddc97]" />
                  <span>Security Policy</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={`${REPO_URL}/security/advisories/new`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#9da4b3] transition-colors hover:text-[#f7f7f2]"
                >
                  <span>Private Security Advisories</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
            <p className="mt-4 rounded-xl border border-[#2a303c] bg-[#141821] p-3 font-mono text-[11px] leading-relaxed text-[#9da4b3]">
              Tokens never leave the server. RustyDB wire connections enforce verified
              TLS certificates and strict hostname checks.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
