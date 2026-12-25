import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { ReleaseInfo } from '../types';
import {
  DEFAULT_RELEASE,
  GITHUB_LATEST_RELEASE_API,
  parseGitHubRelease,
  readBuildTimeRelease,
  readCachedRelease,
  writeCachedRelease,
} from '../lib/release';

const ReleaseContext = createContext<ReleaseInfo>(DEFAULT_RELEASE);

function getSessionStorageSafe(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function ReleaseProvider({ children }: { children: ReactNode }) {
  const [release, setRelease] = useState<ReleaseInfo>(() =>
    readBuildTimeRelease(import.meta.env as Record<string, string | undefined>),
  );
  const initialReleaseRef = useRef<ReleaseInfo>(release);

  useEffect(() => {
    const storage = getSessionStorageSafe();
    const cached = readCachedRelease(storage);
    if (cached) {
      setRelease(cached);
      return;
    }

    const controller = new AbortController();
    let mounted = true;

    const loadLatestRelease = async () => {
      try {
        const response = await fetch(GITHUB_LATEST_RELEASE_API, {
          headers: { Accept: 'application/vnd.github+json' },
          signal: controller.signal,
        });
        if (!response.ok) {
          return;
        }
        const payload: unknown = await response.json();
        const parsed = parseGitHubRelease(payload, initialReleaseRef.current);
        if (!parsed || !mounted || controller.signal.aborted) {
          return;
        }
        writeCachedRelease(parsed, storage);
        setRelease(parsed);
      } catch {
        // Fail silently on offline, rate-limit, CORS, or aborted requests.
      }
    };

    void loadLatestRelease();

    return () => {
      mounted = false;
      controller.abort();
    };
  }, []);

  return <ReleaseContext.Provider value={release}>{children}</ReleaseContext.Provider>;
}

export function useRelease(): ReleaseInfo {
  return useContext(ReleaseContext);
}
