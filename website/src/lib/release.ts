import type { ReleaseInfo } from '../types';

export const REPO_OWNER = 'IPandral';
export const REPO_NAME = 'Matcharr';
export const REPO_URL = 'https://github.com/IPandral/Matcharr';
export const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/IPandral/Matcharr/releases/latest';
export const ALL_RELEASES_URL = 'https://github.com/IPandral/Matcharr/releases';
export const LATEST_DOWNLOAD_URL = 'https://github.com/IPandral/Matcharr/releases/latest';
export const RELEASE_CACHE_KEY = 'matcharr_latest_release_v1';
export const RELEASE_CACHE_TTL_MS = 10 * 60 * 1000;

export const DEFAULT_RELEASE: ReleaseInfo = {
  version: 'v1.3.0',
  name: 'Matcharr 1.3.0',
  publishedAt: '2026-11-21',
  releaseUrl: 'https://github.com/IPandral/Matcharr/releases/tag/v1.3.0',
  downloadUrl: 'https://github.com/IPandral/Matcharr/releases/latest',
  allReleasesUrl: 'https://github.com/IPandral/Matcharr/releases',
  source: 'fallback',
};

function stripLineBreaks(value: string | undefined | null): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function stripAllControlWhitespace(value: string | undefined | null): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/[\r\n\t]+/g, '').trim();
}

export function isValidRepoReleaseUrl(
  url: string,
  owner = REPO_OWNER,
  repo = REPO_NAME,
): boolean {
  if (typeof url !== 'string') {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed || /[\r\n\t]/.test(url)) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.hostname.toLowerCase() !== 'github.com' || parsed.port !== '') {
      return false;
    }
    if (parsed.username !== '' || parsed.password !== '') {
      return false;
    }

    const expectedPrefix = `/${owner.toLowerCase()}/${repo.toLowerCase()}/releases`;
    const lowerPath = parsed.pathname.toLowerCase();
    if (!lowerPath.startsWith(expectedPrefix)) {
      return false;
    }

    const boundaryChar = lowerPath.charAt(expectedPrefix.length);
    if (boundaryChar !== '' && boundaryChar !== '/') {
      return false;
    }

    if (lowerPath.includes('..')) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function formatReleaseDate(
  raw: string | undefined | null,
  fallback = DEFAULT_RELEASE.publishedAt,
): string {
  const trimmed = stripLineBreaks(raw);
  if (!trimmed) {
    return fallback;
  }

  const isoPrefixMatch = /^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/.exec(trimmed);
  if (isoPrefixMatch) {
    const candidate = `${isoPrefixMatch[1]}-${isoPrefixMatch[2]}-${isoPrefixMatch[3]}`;
    const check = new Date(`${candidate}T00:00:00Z`);
    if (!Number.isNaN(check.getTime()) && check.toISOString().slice(0, 10) === candidate) {
      return candidate;
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return fallback;
}

export function readBuildTimeRelease(
  env: Record<string, string | undefined>,
): ReleaseInfo {
  const safeEnv = env ?? {};
  const rawVersion = stripAllControlWhitespace(safeEnv.VITE_RELEASE_VERSION);
  const hasEnvVersion = rawVersion.length > 0;
  const version = hasEnvVersion ? rawVersion : DEFAULT_RELEASE.version;

  const rawName = stripLineBreaks(safeEnv.VITE_RELEASE_NAME);
  const name =
    rawName.length > 0
      ? rawName
      : hasEnvVersion
        ? `Matcharr ${version}`
        : DEFAULT_RELEASE.name;

  const rawDate = stripLineBreaks(safeEnv.VITE_RELEASE_DATE);
  const publishedAt = rawDate
    ? formatReleaseDate(rawDate, DEFAULT_RELEASE.publishedAt)
    : DEFAULT_RELEASE.publishedAt;

  const rawReleaseUrl = stripAllControlWhitespace(safeEnv.VITE_RELEASE_URL);
  const versionTagUrl =
    hasEnvVersion && /^[A-Za-z0-9._-]+$/.test(version)
      ? `${ALL_RELEASES_URL}/tag/${version}`
      : DEFAULT_RELEASE.releaseUrl;
  const defaultReleaseUrl = isValidRepoReleaseUrl(versionTagUrl)
    ? versionTagUrl
    : DEFAULT_RELEASE.releaseUrl;
  const releaseUrl =
    rawReleaseUrl && isValidRepoReleaseUrl(rawReleaseUrl)
      ? rawReleaseUrl
      : defaultReleaseUrl;

  const rawDownloadUrl = stripAllControlWhitespace(safeEnv.VITE_DOWNLOAD_URL);
  const downloadUrl =
    rawDownloadUrl && isValidRepoReleaseUrl(rawDownloadUrl)
      ? rawDownloadUrl
      : DEFAULT_RELEASE.downloadUrl;

  return {
    version,
    name,
    publishedAt,
    releaseUrl,
    downloadUrl,
    allReleasesUrl: ALL_RELEASES_URL,
    source: hasEnvVersion ? 'env' : 'fallback',
  };
}

export function parseGitHubRelease(
  payload: unknown,
  fallback: ReleaseInfo = DEFAULT_RELEASE,
): ReleaseInfo | null {
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    return null;
  }

  const record = payload as Record<string, unknown>;
  if (record.draft === true || record.prerelease === true) {
    return null;
  }

  if (typeof record.tag_name !== 'string' || typeof record.html_url !== 'string') {
    return null;
  }

  const version = stripAllControlWhitespace(record.tag_name);
  if (!version) {
    return null;
  }

  const releaseUrl = record.html_url.trim();
  if (!isValidRepoReleaseUrl(releaseUrl)) {
    return null;
  }

  const rawName = typeof record.name === 'string' ? stripLineBreaks(record.name) : '';
  const name = rawName.length > 0 ? rawName : `Matcharr ${version}`;

  const rawPublishedAt =
    typeof record.published_at === 'string' && record.published_at.trim().length > 0
      ? record.published_at
      : fallback.publishedAt;
  const publishedAt = formatReleaseDate(rawPublishedAt, fallback.publishedAt);

  return {
    version,
    name,
    publishedAt,
    releaseUrl,
    downloadUrl: LATEST_DOWNLOAD_URL,
    allReleasesUrl: ALL_RELEASES_URL,
    source: 'github-api',
  };
}

interface CachedReleaseEnvelope {
  cachedAt: number;
  release: ReleaseInfo;
}

export function readCachedRelease(
  storage?: Pick<Storage, 'getItem' | 'removeItem'> | null,
  now = Date.now(),
): ReleaseInfo | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(RELEASE_CACHE_KEY);
    if (!raw) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      storage.removeItem(RELEASE_CACHE_KEY);
      return null;
    }

    const envelope = parsed as Partial<CachedReleaseEnvelope>;
    const cachedAt = envelope.cachedAt;
    if (
      typeof cachedAt !== 'number' ||
      !Number.isFinite(cachedAt) ||
      now < cachedAt ||
      now - cachedAt >= RELEASE_CACHE_TTL_MS
    ) {
      storage.removeItem(RELEASE_CACHE_KEY);
      return null;
    }

    const candidate = envelope.release as Partial<ReleaseInfo> | undefined;
    if (!candidate || typeof candidate !== 'object') {
      storage.removeItem(RELEASE_CACHE_KEY);
      return null;
    }

    const version = stripAllControlWhitespace(candidate.version);
    const name = stripLineBreaks(candidate.name);
    const publishedAtRaw = stripLineBreaks(candidate.publishedAt);
    const releaseUrl =
      typeof candidate.releaseUrl === 'string' ? candidate.releaseUrl.trim() : '';
    const downloadUrl =
      typeof candidate.downloadUrl === 'string' ? candidate.downloadUrl.trim() : '';
    const allReleasesUrl =
      typeof candidate.allReleasesUrl === 'string'
        ? candidate.allReleasesUrl.trim()
        : ALL_RELEASES_URL;
    const source = candidate.source;

    if (
      !version ||
      !name ||
      !publishedAtRaw ||
      !isValidRepoReleaseUrl(releaseUrl) ||
      !isValidRepoReleaseUrl(downloadUrl) ||
      !isValidRepoReleaseUrl(allReleasesUrl) ||
      (source !== 'env' && source !== 'github-api' && source !== 'fallback')
    ) {
      storage.removeItem(RELEASE_CACHE_KEY);
      return null;
    }

    return {
      version,
      name,
      publishedAt: formatReleaseDate(publishedAtRaw),
      releaseUrl,
      downloadUrl,
      allReleasesUrl,
      source,
    };
  } catch {
    return null;
  }
}

export function writeCachedRelease(
  release: ReleaseInfo,
  storage?: Pick<Storage, 'setItem'> | null,
  now = Date.now(),
): void {
  if (!storage) {
    return;
  }

  if (
    !isValidRepoReleaseUrl(release.releaseUrl) ||
    !isValidRepoReleaseUrl(release.downloadUrl) ||
    !isValidRepoReleaseUrl(release.allReleasesUrl)
  ) {
    return;
  }

  try {
    const payload: CachedReleaseEnvelope = {
      cachedAt: now,
      release,
    };
    storage.setItem(RELEASE_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Fail silently when storage is disabled or quota is exceeded.
  }
}
