export interface ReleaseInfo {
  version: string;
  name: string;
  publishedAt: string;
  releaseUrl: string;
  downloadUrl: string;
  allReleasesUrl: string;
  source: 'env' | 'github-api' | 'fallback';
}

export interface HeroSnippet {
  id: string;
  label: string;
  filename: string;
  language: string;
  description: string;
  code: string;
}

export interface KeyMetric {
  label: string;
  value: string;
  detail: string;
  accent: 'amber' | 'match' | 'wire' | 'ink';
}

export interface CapabilityCard {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  sourcePath: string;
  featured?: boolean;
  accent: 'amber' | 'match' | 'wire' | 'skip';
}

export interface ArchNode {
  id: string;
  label: string;
  sublabel: string;
  layer: 'client' | 'app' | 'database' | 'media';
  x: number;
  y: number;
  width: number;
  height: number;
  protocol: string;
  summary: string;
  responsibilities: string[];
  securityNotes: string[];
  sourceFiles: { path: string; note: string }[];
}

export interface ArchEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  kind: 'http' | 'internal' | 'tls-wire' | 'media-api';
}

export interface TestSuiteItem {
  id: string;
  file: string;
  category: 'python-unit' | 'rustydb-integration' | 'js-unit';
  runner: 'pytest' | 'node --test';
  testCount: number;
  coverageFocus: string;
  requiresLiveDb: boolean;
  command: string;
}

export interface TradeoffItem {
  id: string;
  dimension: string;
  implementedApproach: string;
  benefit: string;
  tradeoff: string;
  category: 'sync' | 'storage' | 'matching' | 'security';
  sourcePath: string;
}

export interface QuickStartTab {
  id: string;
  label: string;
  badge: string;
  summary: string;
  steps: {
    title: string;
    note?: string;
    code: string;
  }[];
}

export interface EnvVarEntry {
  name: string;
  defaultValue: string;
  required: 'Required' | 'Plex' | 'Jellyfin' | 'Optional' | 'Compose';
  category: 'Core' | 'RustyDB' | 'Plex' | 'Jellyfin' | 'Matching & Polling' | 'Docker';
  description: string;
}

export interface ApiEndpointEntry {
  method: 'GET' | 'POST' | 'GET/POST';
  path: string;
  group: 'JSON API' | 'Web & Rooms' | 'Media & Health';
  auth: string;
  description: string;
  contract: string;
}

export interface CliAndSchemaEntry {
  kind: 'CLI' | 'Script' | 'Migration';
  name: string;
  target: string;
  description: string;
  details: string[];
}

export interface LimitationEntry {
  title: string;
  detail: string;
  category: 'Limitation' | 'Roadmap';
  sourcePath: string;
}

export interface SimMovie {
  id: string;
  title: string;
  releaseYear: number;
  durationMinutes: number;
  contentRating: string;
  audienceRating: number;
  criticRating: number;
  genres: string[];
  sourceFeed: 'recently_added' | 'recently_released' | 'random' | 'bonus_suggestion';
  summary: string;
  watched: boolean;
  posterGradient: [string, string, string];
}

export interface SimMember {
  id: string;
  displayName: string;
  role: 'owner' | 'member';
  isEligible: boolean;
}

export interface SimSwipeRecord {
  id: string;
  movieId: string;
  participantId: string;
  decision: 'like' | 'skip';
  idempotencyKey: string;
  createdAt: number;
}

export interface SimMatchRecord {
  id: string;
  movieId: string;
  matchedAt: number;
  likedBy: string[];
}

export interface SimTxLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'match' | 'warn' | 'tx';
  message: string;
}

export interface PoolWeights {
  recentlyAdded: number;
  recentlyReleased: number;
  random: number;
}

export interface PlaygroundState {
  roomName: string;
  inviteCode: string;
  sessionId: string;
  sessionStatus: 'active' | 'completed';
  activeMemberId: string;
  members: SimMember[];
  pool: SimMovie[];
  weights: PoolWeights;
  swipes: SimSwipeRecord[];
  matches: SimMatchRecord[];
  finishVotes: string[];
  finalVotes: Record<string, string>;
  conflictMode: boolean;
  conflictRetriesCount: number;
  txLog: SimTxLogEntry[];
  clock: number;
}

export interface RankedMatchResult {
  match: SimMatchRecord;
  movie: SimMovie;
  voteCount: number;
  voters: string[];
}

export interface FinalResultsSummary {
  ranked: RankedMatchResult[];
  votesCast: number;
  eligibleMembers: number;
  winner: RankedMatchResult | null;
  isTied: boolean;
}

export interface TerminalCommandResult {
  state: PlaygroundState;
  output: string[];
  tone?: 'default' | 'match' | 'warn';
}
