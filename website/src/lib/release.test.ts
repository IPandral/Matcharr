import { describe, expect, it, vi } from 'vitest';
import type { ReleaseInfo } from '../types';
import {
  ALL_RELEASES_URL,
  DEFAULT_RELEASE,
  formatReleaseDate,
  isValidRepoReleaseUrl,
  LATEST_DOWNLOAD_URL,
  parseGitHubRelease,
  readBuildTimeRelease,
  readCachedRelease,
  RELEASE_CACHE_KEY,
  RELEASE_CACHE_TTL_MS,
  writeCachedRelease,
} from './release';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    store,
    getItem: vi.fn((key: string) => (store.has(key) ? store.get(key)! : null)),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

describe('isValidRepoReleaseUrl', () => {
  it('accepts canonical Matcharr GitHub release URLs', () => {
    expect(
      isValidRepoReleaseUrl('https://github.com/IPandral/Matcharr/releases/tag/v1.3.0'),
    ).toBe(true);
    expect(
      isValidRepoReleaseUrl('https://github.com/IPandral/Matcharr/releases/latest'),
    ).toBe(true);
    expect(
      isValidRepoReleaseUrl('https://github.com/IPandral/Matcharr/releases'),
    ).toBe(true);
    expect(
      isValidRepoReleaseUrl('  https://github.com/ipandral/matcharr/releases/tag/v1.4.2  '),
    ).toBe(true);
  });

  it('rejects non-HTTPS, third-party domains, and other GitHub repositories', () => {
    expect(
      isValidRepoReleaseUrl('http://github.com/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://evil.com/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://github.com.evil.com/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://api.github.com/repos/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://github.com/other/repo/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://github.com/IPandral/Matcharr-fork/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://github.com/IPandral/Matcharr/releases-spoof'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://github.com:8443/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
  });

  it('rejects javascript: schemes, embedded credentials, path traversal, and control whitespace', () => {
    expect(isValidRepoReleaseUrl('javascript:alert(1)')).toBe(false);
    expect(
      isValidRepoReleaseUrl('javascript://github.com/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl(
        'https://user:secret@github.com/IPandral/Matcharr/releases/latest',
      ),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl('https://token@github.com/IPandral/Matcharr/releases/latest'),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl(
        'https://github.com/IPandral/Matcharr/releases/../../other/repo',
      ),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl(
        'https://github.com/IPandral/Matcharr/releases/tag/..%2F..%2Fevil',
      ),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl(
        'https://github.com/IPandral/Matcharr/releases/tag/v1..0',
      ),
    ).toBe(false);
    expect(
      isValidRepoReleaseUrl(
        'https://github.com/IPandral/Matcharr/releases/tag/v1.3.0\r\n',
      ),
    ).toBe(false);
    expect(isValidRepoReleaseUrl('')).toBe(false);
    expect(isValidRepoReleaseUrl(null as unknown as string)).toBe(false);
  });
});

describe('formatReleaseDate & readBuildTimeRelease', () => {
  it('reads valid VITE_RELEASE_* env vars and strips CR/LF control characters', () => {
    const release = readBuildTimeRelease({
      VITE_RELEASE_VERSION: 'v1.4.0\r\n',
      VITE_RELEASE_NAME: 'Matcharr\r\n1.4.0',
      VITE_RELEASE_DATE: '2026-12-15T18:45:00Z\r\n',
      VITE_RELEASE_URL:
        'https://github.com/IPandral/Matcharr/releases/tag/v1.4.0\r\n',
      VITE_DOWNLOAD_URL:
        'https://github.com/IPandral/Matcharr/releases/download/v1.4.0/matcharr.tar.gz\r\n',
    });

    expect(release).toEqual({
      version: 'v1.4.0',
      name: 'Matcharr 1.4.0',
      publishedAt: '2026-12-15',
      releaseUrl: 'https://github.com/IPandral/Matcharr/releases/tag/v1.4.0',
      downloadUrl:
        'https://github.com/IPandral/Matcharr/releases/download/v1.4.0/matcharr.tar.gz',
      allReleasesUrl: ALL_RELEASES_URL,
      source: 'env',
    });
  });

  it('falls back safely to DEFAULT_RELEASE when env vars are omitted', () => {
    expect(readBuildTimeRelease({})).toEqual(DEFAULT_RELEASE);
  });

  it('falls back to safe URLs and dates when VITE_RELEASE_URL, VITE_DOWNLOAD_URL, or date are invalid', () => {
    const release = readBuildTimeRelease({
      VITE_RELEASE_VERSION: 'v1.5.0',
      VITE_RELEASE_DATE: 'not-a-valid-date',
      VITE_RELEASE_URL: 'https://evil.com/IPandral/Matcharr/releases/tag/v1.5.0',
      VITE_DOWNLOAD_URL: 'http://github.com/IPandral/Matcharr/releases/latest',
    });

    expect(release.version).toBe('v1.5.0');
    expect(release.name).toBe('Matcharr v1.5.0');
    expect(release.publishedAt).toBe(DEFAULT_RELEASE.publishedAt);
    expect(release.releaseUrl).toBe(
      'https://github.com/IPandral/Matcharr/releases/tag/v1.5.0',
    );
    expect(release.downloadUrl).toBe(DEFAULT_RELEASE.downloadUrl);
    expect(release.source).toBe('env');

    // Also verify unparseable out-of-range dates fall back cleanly
    expect(formatReleaseDate('2026-13-45', '2026-11-21')).toBe('2026-11-21');
    expect(formatReleaseDate('   ', '2026-11-21')).toBe('2026-11-21');
  });
});

describe('parseGitHubRelease', () => {
  it('parses a valid GitHub latest release payload, formats ISO date, and sets github-api source', () => {
    const parsed = parseGitHubRelease({
      tag_name: 'v1.4.1',
      name: 'Matcharr 1.4.1',
      published_at: '2026-12-20T09:15:30Z',
      html_url: 'https://github.com/IPandral/Matcharr/releases/tag/v1.4.1',
      draft: false,
      prerelease: false,
    });

    expect(parsed).toEqual({
      version: 'v1.4.1',
      name: 'Matcharr 1.4.1',
      publishedAt: '2026-12-20',
      releaseUrl: 'https://github.com/IPandral/Matcharr/releases/tag/v1.4.1',
      downloadUrl: LATEST_DOWNLOAD_URL,
      allReleasesUrl: ALL_RELEASES_URL,
      source: 'github-api',
    });
  });

  it('derives default release name and fallback date when optional fields are blank', () => {
    const parsed = parseGitHubRelease({
      tag_name: 'v1.4.2',
      name: '   ',
      published_at: '',
      html_url: 'https://github.com/IPandral/Matcharr/releases/tag/v1.4.2',
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.name).toBe('Matcharr v1.4.2');
    expect(parsed?.publishedAt).toBe(DEFAULT_RELEASE.publishedAt);
  });

  it('rejects drafts, prereleases, missing tag_name, spoofed html_url, and non-object inputs', () => {
    const baseValid = {
      tag_name: 'v1.4.1',
      name: 'Matcharr 1.4.1',
      published_at: '2026-12-20T09:15:30Z',
      html_url: 'https://github.com/IPandral/Matcharr/releases/tag/v1.4.1',
    };

    expect(parseGitHubRelease({ ...baseValid, draft: true })).toBeNull();
    expect(parseGitHubRelease({ ...baseValid, prerelease: true })).toBeNull();
    expect(parseGitHubRelease({ ...baseValid, tag_name: undefined })).toBeNull();
    expect(parseGitHubRelease({ ...baseValid, tag_name: '\r\n\t ' })).toBeNull();
    expect(
      parseGitHubRelease({
        ...baseValid,
        html_url: 'https://evil.com/IPandral/Matcharr/releases/tag/v1.4.1',
      }),
    ).toBeNull();
    expect(
      parseGitHubRelease({
        ...baseValid,
        html_url: 'https://github.com/someone-else/Matcharr/releases/tag/v1.4.1',
      }),
    ).toBeNull();
    expect(
      parseGitHubRelease({
        ...baseValid,
        html_url: 'http://github.com/IPandral/Matcharr/releases/tag/v1.4.1',
      }),
    ).toBeNull();

    expect(parseGitHubRelease(null)).toBeNull();
    expect(parseGitHubRelease(undefined)).toBeNull();
    expect(parseGitHubRelease('v1.4.1')).toBeNull();
    expect(parseGitHubRelease(12345)).toBeNull();
    expect(parseGitHubRelease([baseValid])).toBeNull();
  });
});

describe('readCachedRelease & writeCachedRelease', () => {
  const sampleRelease: ReleaseInfo = {
    version: 'v1.3.5',
    name: 'Matcharr 1.3.5',
    publishedAt: '2026-12-10',
    releaseUrl: 'https://github.com/IPandral/Matcharr/releases/tag/v1.3.5',
    downloadUrl: LATEST_DOWNLOAD_URL,
    allReleasesUrl: ALL_RELEASES_URL,
    source: 'github-api',
  };

  it('returns cached entry within 10-minute TTL and evicts expired entries after TTL', () => {
    const storage = createMemoryStorage();
    const baseNow = 1_700_000_000_000;

    writeCachedRelease(sampleRelease, storage, baseNow);
    expect(storage.setItem).toHaveBeenCalledTimes(1);

    const withinTtl = readCachedRelease(
      storage,
      baseNow + RELEASE_CACHE_TTL_MS - 1,
    );
    expect(withinTtl).toEqual(sampleRelease);

    const atExactExpiry = readCachedRelease(
      storage,
      baseNow + RELEASE_CACHE_TTL_MS,
    );
    expect(atExactExpiry).toBeNull();
    expect(storage.removeItem).toHaveBeenCalledWith(RELEASE_CACHE_KEY);
    expect(storage.store.has(RELEASE_CACHE_KEY)).toBe(false);
  });

  it('evicts future-dated timestamps and corrupt/non-object envelopes without throwing', () => {
    const futureStorage = createMemoryStorage();
    writeCachedRelease(sampleRelease, futureStorage, 2_000_000);
    expect(readCachedRelease(futureStorage, 1_999_999)).toBeNull();
    expect(futureStorage.removeItem).toHaveBeenCalledWith(RELEASE_CACHE_KEY);

    const corruptJsonStorage = createMemoryStorage({
      [RELEASE_CACHE_KEY]: '{corrupt-json',
    });
    expect(readCachedRelease(corruptJsonStorage)).toBeNull();

    const arrayEnvelopeStorage = createMemoryStorage({
      [RELEASE_CACHE_KEY]: '["not-an-object"]',
    });
    expect(readCachedRelease(arrayEnvelopeStorage)).toBeNull();
    expect(arrayEnvelopeStorage.removeItem).toHaveBeenCalledWith(RELEASE_CACHE_KEY);

    expect(readCachedRelease(null)).toBeNull();
    expect(() => writeCachedRelease(sampleRelease, null)).not.toThrow();
  });

  it('handles storage exceptions fail-silently on both read and write', () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error('SecurityError: storage disabled');
      },
      removeItem: () => {
        throw new Error('SecurityError: storage disabled');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };

    expect(() => writeCachedRelease(sampleRelease, throwingStorage)).not.toThrow();
    expect(readCachedRelease(throwingStorage)).toBeNull();
  });

  it('re-validates URLs and source on read and write so tampered cache values are rejected', () => {
    const writeGuardStorage = createMemoryStorage();
    writeCachedRelease(
      {
        ...sampleRelease,
        releaseUrl: 'https://evil.com/IPandral/Matcharr/releases/tag/v1.3.5',
      },
      writeGuardStorage,
    );
    expect(writeGuardStorage.setItem).not.toHaveBeenCalled();

    const tamperedReleaseUrlStorage = createMemoryStorage({
      [RELEASE_CACHE_KEY]: JSON.stringify({
        cachedAt: 1_000_000,
        release: {
          ...sampleRelease,
          releaseUrl: 'https://evil.com/IPandral/Matcharr/releases/tag/v1.3.5',
        },
      }),
    });
    expect(readCachedRelease(tamperedReleaseUrlStorage, 1_000_500)).toBeNull();
    expect(tamperedReleaseUrlStorage.removeItem).toHaveBeenCalledWith(
      RELEASE_CACHE_KEY,
    );

    const tamperedDownloadStorage = createMemoryStorage({
      [RELEASE_CACHE_KEY]: JSON.stringify({
        cachedAt: 1_000_000,
        release: {
          ...sampleRelease,
          downloadUrl: 'javascript:alert(1)',
        },
      }),
    });
    expect(readCachedRelease(tamperedDownloadStorage, 1_000_500)).toBeNull();
    expect(tamperedDownloadStorage.removeItem).toHaveBeenCalledWith(
      RELEASE_CACHE_KEY,
    );

    const tamperedSourceStorage = createMemoryStorage({
      [RELEASE_CACHE_KEY]: JSON.stringify({
        cachedAt: 1_000_000,
        release: {
          ...sampleRelease,
          source: 'tampered-source',
        },
      }),
    });
    expect(readCachedRelease(tamperedSourceStorage, 1_000_500)).toBeNull();
    expect(tamperedSourceStorage.removeItem).toHaveBeenCalledWith(RELEASE_CACHE_KEY);
  });
});
