import type {
  ApiEndpointEntry,
  ArchEdge,
  ArchNode,
  CapabilityCard,
  CliAndSchemaEntry,
  EnvVarEntry,
  HeroSnippet,
  KeyMetric,
  LimitationEntry,
  QuickStartTab,
  TestSuiteItem,
  TradeoffItem,
} from '../types';

export const HERO_SNIPPETS: HeroSnippet[] = [
  {
    id: 'docker-compose',
    label: 'Docker Compose',
    filename: 'docker-compose.yml',
    language: 'yaml',
    description:
      'Digest-pinned RustyDB wire server over internal TLS :3307 paired with loopback-bound Matcharr.',
    code: `services:
  rustydb:
    image: ghcr.io/ipandral/rustydb@sha256:0a407ae751b30b8a4e11c154556276b428e2a63a71076063c770599289a5786e
    expose: ["3307", "8080"]
    environment:
      RUSTYDB_WIRE_PORT: 3307
      RUSTYDB_TLS_CERT: /tls/server.crt
      RUSTYDB_TLS_KEY: /tls/server.key
      RUSTYDB_TLS_CA: /tls/ca.crt

  matcharr:
    image: \${MATCHARR_IMAGE:-ghcr.io/ipandral/matcharr:latest}
    depends_on:
      rustydb: { condition: service_healthy }
    ports:
      - "\${MATCHARR_BIND_ADDRESS:-127.0.0.1}:\${MATCHARR_PORT:-5000}:5000"`,
  },
  {
    id: 'flask-cli',
    label: 'Flask CLI',
    filename: 'terminal',
    language: 'bash',
    description:
      'Generate private RustyDB X.509 certificates, apply transactional SQL migrations, and sync Plex or Jellyfin.',
    code: `# 1. Provision 2048-bit private CA + SAN-verified server cert for host 'rustydb'
bash scripts/generate-rustydb-tls.sh ./rustydb-tls

# 2. Apply migrations/001..003.sql (17 RustyDB tables, one tx per file)
flask --app run.py db-migrate

# 3. Normalize Plex or Jellyfin movie metadata into RustyDB cache
flask --app run.py media-sync`,
  },
  {
    id: 'json-api',
    label: 'JSON API',
    filename: 'POST /api/rooms/<room_id>/sessions/<session_id>/swipes',
    language: 'json',
    description:
      'CSRF-protected, idempotent swipe mutation executing unanimous consensus inside a serializable RustyDB transaction.',
    code: `// Request (Headers: X-CSRF-Token, Cookie: session=<HttpOnly-signed>)
{
  "movie_id": "7f9c2b14-58d0-4b2e-9a44-0d8e51b321a9",
  "decision": "like",
  "idempotency_key": "c1f8a220-7b13-4c9e-86c4-3a95f7120e4d"
}

// Response (200 OK · unanimous consensus reached)
{
  "success": true,
  "matched": true,
  "session_completed": false,
  "next_movie_available": true,
  "match": {
    "id": "e4d12c90-2b4f-41b8-9d2a-88f10b73c9e1",
    "title": "Dune: Part Two",
    "release_year": 2024,
    "poster_url": "/media/poster/7f9c2b14-58d0-4b2e-9a44-0d8e51b321a9"
  }
}`,
  },
  {
    id: 'health-check',
    label: 'Health Check',
    filename: 'GET /health',
    language: 'json',
    description:
      'Verifies live RustyDB @@version wire reachability and latest media sync telemetry without leaking credentials.',
    code: `{
  "status": "ok",
  "database": "ok",
  "media_server": "plex",
  "media_last_sync": {
    "status": "completed",
    "movies_received": 418,
    "movies_created": 12,
    "movies_updated": 406,
    "error_message": null,
    "started_at": 1763754910,
    "completed_at": 1763754914
  }
}`,
  },
];

export const KEY_METRICS: KeyMetric[] = [
  {
    label: 'Runtime Stack',
    value: 'Python 3.15',
    detail: 'Flask 3.1.3 + Gunicorn 27.0.1 (2 workers × 4 threads, non-root UID 10001)',
    accent: 'amber',
  },
  {
    label: 'Database Wire',
    value: 'RustyDB TLS',
    detail: 'MySQL wire :3307, caching_sha2_password, verified CA & hostname',
    accent: 'wire',
  },
  {
    label: 'Media Providers',
    value: 'Plex & Jellyfin',
    detail: 'Movies sync + server-side authenticated 64 KB chunked artwork proxy',
    accent: 'amber',
  },
  {
    label: 'Verified Suite',
    value: '69 Tests',
    detail: '54 Python unit + 7 live RustyDB integration + 8 Node.js tests',
    accent: 'match',
  },
  {
    label: 'Zero Friction',
    value: '0 Accounts',
    detail: 'Signed HttpOnly cookie UUID, 8-char invite codes & SVG QR quick-join',
    accent: 'ink',
  },
];

export const CAPABILITIES: CapabilityCard[] = [
  {
    id: 'unanimous-consensus',
    eyebrow: 'Transactional Matching',
    title: 'Frozen Pools & Unanimous Group Consensus',
    description:
      'Launching a lobby snapshots active room members and the candidate movie pool into frozen session tables, then records every swipe idempotently inside a single RustyDB transaction.',
    highlights: [
      'Creates a match strictly when likes === eligible_count and skips === 0',
      'Allows undoing the latest swipe only while active and before a confirmed match',
      'Ranks completed matches by final votes, audience rating, critic rating, and match timestamp',
    ],
    sourcePath: 'app/matching/services.py',
    featured: true,
    accent: 'match',
  },
  {
    id: 'rustydb-wire-protocol',
    eyebrow: 'Database Layer',
    title: 'RustyDB MySQL-Wire Client & Serializable Retries',
    description:
      'Built exclusively for RustyDB over TLS port 3307 using pure-Python mysql-connector-python 26.10.0 with strict X.509 certificate and hostname verification.',
    highlights: [
      'Prepared binary cursors for writes paired with text-result cursors for reliable numeric reads',
      'Bounded jittered retry loop in run_transaction on Serialization conflict errors',
      '17 normalized tables across 3 transactional SQL migrations with zero SQLite/ORM fallback',
    ],
    sourcePath: 'app/database/rustydb.py',
    accent: 'wire',
  },
  {
    id: 'dual-media-sync-proxy',
    eyebrow: 'Plex & Jellyfin',
    title: 'Locked Background Sync & Token-Safe Artwork Proxy',
    description:
      'Normalizes Plex XML or Jellyfin JSON movie catalogs into one RustyDB cache while keeping X-Plex-Token and Jellyfin API keys strictly on the server.',
    highlights: [
      'First-request daemon sync coordinated across Gunicorn workers via fcntl/msvcrt file locks',
      'Streams /media/poster/<id> and /media/background/<id> in 64 KB chunks with 24h private cache',
      'Never emits upstream media URLs, tokens, or internal IPs in HTML, JSON, or /health',
    ],
    sourcePath: 'app/plex/coordinator.py',
    accent: 'amber',
  },
  {
    id: 'lobbies-weighted-mix',
    eyebrow: 'Room Orchestration',
    title: 'Pre-Session Lobbies, Bonus Picks & 25/25/50 Weighted Mix',
    description:
      'Room owners configure genre, runtime, release-year, and watched filters, open a readiness lobby for member bonus suggestions, and normalize discovery sliders automatically.',
    highlights: [
      'Largest-remainder quota allocation across Recently Added, Recently Released, and Random',
      'Live synced-library search lets lobby members append bonus movie picks before start',
      'Automatic cleanup expires selection sessions older than 24 hours (86,400 seconds)',
    ],
    sourcePath: 'app/rooms/services.py',
    accent: 'amber',
  },
  {
    id: 'zero-account-identity',
    eyebrow: 'Living-Room UX',
    title: 'Anonymous Cookie UUIDs, Invite Codes & Private SVG QR',
    description:
      'Visitors enter only a display name—Matcharr mints a random participant UUID in a signed session cookie and lets phones join immediately via invite link or SVG QR code.',
    highlights: [
      '32-character unambiguous invite alphabet (ABCDEFGHJKLMNPQRSTUVWXYZ23456789)',
      'On-the-fly vector QR generation at /rooms/<room_id>/invite-qr.svg using qrcode 8.2',
      'Pointer Events, touch gestures, keyboard arrows, and fallback LAN UUID generation',
    ],
    sourcePath: 'app/rooms/routes.py',
    accent: 'match',
  },
  {
    id: 'hardened-http-tls',
    eyebrow: 'Defense in Depth',
    title: 'CSRF, Strict CSP, Invite Throttling & Private CA Script',
    description:
      'Enforces cryptographic secret validation on startup, constant-time CSRF checks on every form and JSON mutation, and strict Content-Security-Policy headers.',
    highlights: [
      'Rejects SECRET_KEY < 32 chars and placeholder database passwords outside test mode',
      'Throttles invalid room invite attempts per browser session (8 attempts / 300s window)',
      'Includes scripts/generate-rustydb-tls.sh with openssl verify -x509_strict validation',
    ],
    sourcePath: 'scripts/generate-rustydb-tls.sh',
    accent: 'skip',
  },
];

export const ARCHITECTURE_NODES: ArchNode[] = [
  {
    id: 'browser-client',
    label: 'Browser Clients',
    sublabel: 'Jinja + Pointer Events',
    layer: 'client',
    x: 24,
    y: 150,
    width: 176,
    height: 116,
    protocol: 'HTTPS · HTML + JSON',
    summary:
      'Server-rendered Jinja templates enhanced with vanilla JavaScript modules for pointer/keyboard swiping, pool sliders, and 750 ms room polling.',
    responsibilities: [
      'Captures touch, mouse, stylus, keyboard arrow, and button swipes with input gating',
      'Polls room, swipe, and final-vote status every 750 ms and immediately on visibility/online focus',
      'Generates per-swipe idempotency UUIDs (with cryptographic fallback on plain-HTTP LAN phones)',
    ],
    securityNotes: [
      'Zero React bundle or client-side media credentials; scripts satisfy strict script-src \'self\' CSP',
      'Sends X-CSRF-Token header on every POST mutation to /api/*',
    ],
    sourceFiles: [
      { path: 'app/static/js/swipe.js', note: 'Card deck lifecycle, undo & finish-vote UI bindings' },
      { path: 'app/static/js/swipe-logic.js', note: 'Pure gesture threshold, velocity & key gate logic' },
      { path: 'app/static/js/room-status.js', note: '750 ms live lobby, match & completion synchronization' },
      { path: 'app/static/js/pool-mix.js', note: 'Relative 0–100 discovery mix slider feedback' },
    ],
  },
  {
    id: 'flask-gateway',
    label: 'Flask Web & Auth',
    sublabel: 'Cookies · CSRF · CSP',
    layer: 'app',
    x: 238,
    y: 56,
    width: 184,
    height: 120,
    protocol: 'Gunicorn :5000 HTTP',
    summary:
      'Application factory enforcing startup secret checks, signed session cookies, constant-time CSRF validation, HTML routes, QR SVG rendering, and /health.',
    responsibilities: [
      'Mints signed HttpOnly participant_id cookies and handles /join/<invite_code> quick-join',
      'Renders private SVG QR codes and enforces 8-attempt / 300-second invite failure throttling',
      'Exposes GET /health reporting RustyDB ping and latest media sync run status',
    ],
    securityNotes: [
      'Applies CSP default-src \'self\', frame-ancestors \'none\', X-Frame-Options: DENY, nosniff',
      'Caps request payloads via MAX_CONTENT_LENGTH (1 MiB default)',
    ],
    sourceFiles: [
      { path: 'app/__init__.py', note: 'App factory, CSRF hook, security headers, db-migrate & /health' },
      { path: 'app/config.py', note: 'Environment configuration & Secure/HttpOnly/Lax cookie defaults' },
      { path: 'app/identity/routes.py', note: 'Display-name onboarding and live name updates' },
      { path: 'app/rooms/routes.py', note: 'Rooms, quick-join, QR SVG, lobby launch & session actions' },
    ],
  },
  {
    id: 'json-polling-api',
    label: 'JSON Polling API',
    sublabel: 'REST /api/* · no-store',
    layer: 'app',
    x: 238,
    y: 240,
    width: 184,
    height: 120,
    protocol: 'JSON + X-CSRF-Token',
    summary:
      'Dedicated /api blueprint serving non-cached live room snapshots, next-card fetches, idempotent swipes, undo, lobby suggestions, and final votes.',
    responsibilities: [
      'Sets Cache-Control: private, no-store on all GET responses to prevent stale room state',
      'Validates payload schemas and translates domain errors into 400 / 401 / 403 / 404 / 409 JSON',
      'Coordinates lobby movie search, bonus suggestions, member readiness, and final-vote tallies',
    ],
    securityNotes: [
      'Requires active session participant_id and server-verified room/session membership on every call',
      'Rewrites movie poster/background paths to local /media/* proxy URLs',
    ],
    sourceFiles: [
      { path: 'app/rooms/api.py', note: '13 JSON endpoints under /api/rooms/*' },
      { path: 'app/static/js/api.js', note: 'Fetch wrapper injecting X-CSRF-Token headers' },
      { path: 'app/static/js/results.js', note: 'Final-vote polling & winner announcement client' },
    ],
  },
  {
    id: 'matching-engine',
    label: 'Room & Match Services',
    sublabel: 'Frozen Pool · Consensus',
    layer: 'app',
    x: 460,
    y: 56,
    width: 184,
    height: 120,
    protocol: 'Transactional Domain',
    summary:
      'Core domain services managing rooms, lobbies, weighted movie sampling, frozen eligibility snapshots, unanimous match creation, swipe undo, and tie-broken rankings.',
    responsibilities: [
      'Normalizes 0–100 mix weights and appends lobby bonus picks into frozen session_movies',
      'Executes swipe + consensus check + match creation + auto-completion atomically in one tx',
      'Deletes sessions older than 24 hours and restores stale cookie participants after DB resets',
    ],
    securityNotes: [
      'Blocks late joiners from altering active session consensus counts',
      'Forbids undoing any swipe whose movie already produced a confirmed group match',
    ],
    sourceFiles: [
      { path: 'app/matching/services.py', note: 'next_movie, record_swipe, undo_last_swipe & session_results' },
      { path: 'app/rooms/services.py', note: 'Rooms, lobbies, _weighted_movie_pool & 24h expiry cleanup' },
      { path: 'app/identity/services.py', note: 'Participant UUID persistence & membership name sync' },
    ],
  },
  {
    id: 'media-coordinator',
    label: 'Sync & Artwork Proxy',
    sublabel: 'FileLock · 64KB Stream',
    layer: 'media',
    x: 460,
    y: 240,
    width: 184,
    height: 120,
    protocol: 'Locked Worker + Stream',
    summary:
      'Coordinates non-overlapping startup, web, and CLI media sync runs across processes and proxies authenticated poster/backdrop images.',
    responsibilities: [
      'Triggers a non-blocking daemon sync on first request (claimed by a single Gunicorn worker)',
      'Acquires thread + cross-platform OS file lock (fcntl/msvcrt) so concurrent syncs never collide',
      'Streams upstream images in 64 KB chunks after verifying image/* Content-Type',
    ],
    securityNotes: [
      'Requires authenticated participant session for /media/poster/* and /media/background/*',
      'Sanitizes sync failures in plex_sync_runs without storing tokens or upstream URLs',
    ],
    sourceFiles: [
      { path: 'app/plex/coordinator.py', note: 'MediaSyncCoordinator, Gunicorn claim & _FileLock' },
      { path: 'app/plex/sync.py', note: 'Normalized movie upsert pipeline & plex_sync_runs audit' },
      { path: 'app/plex/routes.py', note: 'media-sync CLI, POST /media/sync & /media/* image proxy' },
    ],
  },
  {
    id: 'rustydb-wire',
    label: 'RustyDB Server',
    sublabel: 'MySQL Wire :3307 TLS',
    layer: 'database',
    x: 680,
    y: 56,
    width: 156,
    height: 120,
    protocol: 'TLS + caching_sha2',
    summary:
      'Required transactional database accessed over the MySQL wire protocol on port 3307 with verified CA certificates and serializable conflict detection.',
    responsibilities: [
      'Stores 17 application tables + schema_migrations using TEXT, INTEGER, FLOAT, BOOLEAN, NULL',
      'Enforces PRIMARY KEY, composite UNIQUE, CHECK constraints, indexes, and RESTRICT foreign keys',
      'Raises Serialization conflict on concurrent write races, retried cleanly by run_transaction',
    ],
    securityNotes: [
      'Exposed only on internal Docker Compose network (ports 3307/8080 never published to host)',
      'Requires ssl_verify_cert=True, ssl_verify_identity=True, and caching_sha2_password',
    ],
    sourceFiles: [
      { path: 'app/database/rustydb.py', note: 'RustyDB wire client, BEGIN/COMMIT/ROLLBACK & ping' },
      { path: 'app/database/transaction.py', note: 'run_transaction bounded jittered conflict retry' },
      { path: 'app/database/migrations.py', note: 'Per-file transactional SQL migration runner' },
      { path: 'migrations/001_initial.sql', note: 'Base RustyDB v0.3.0-beta relational schema' },
    ],
  },
  {
    id: 'media-servers',
    label: 'Plex or Jellyfin',
    sublabel: ':32400 XML · :8096 JSON',
    layer: 'media',
    x: 680,
    y: 240,
    width: 156,
    height: 120,
    protocol: 'X-Plex-Token / API Key',
    summary:
      'External self-hosted Plex Media Server or Jellyfin instance supplying movie metadata, ratings, watched state, and artwork.',
    responsibilities: [
      'PlexHTTPClient reads /library/sections/<id>/all XML with X-Plex-Token request headers',
      'JellyfinHTTPClient resolves user Views and reads /Users/<id>/Items JSON with MediaBrowser Token',
      'Supplies deep watch links (plex://play/... or Jellyfin /web/#/details?id=...)',
    ],
    securityNotes: [
      'Credentials are sent exclusively in HTTP headers—never in query strings or browser payloads',
      'Image fetcher validates leading path prefixes (/ for Plex, /Items/.../Images/ for Jellyfin)',
    ],
    sourceFiles: [
      { path: 'app/plex/client.py', note: 'PlexHTTPClient XML parser & authenticated image stream' },
      { path: 'app/jellyfin/client.py', note: 'JellyfinHTTPClient JSON view resolver & image stream' },
    ],
  },
];

export const ARCHITECTURE_EDGES: ArchEdge[] = [
  {
    id: 'edge-browser-web',
    from: 'browser-client',
    to: 'flask-gateway',
    label: 'HTML, Forms & QR',
    kind: 'http',
  },
  {
    id: 'edge-browser-api',
    from: 'browser-client',
    to: 'json-polling-api',
    label: '750ms Poll & Swipes',
    kind: 'http',
  },
  {
    id: 'edge-web-matching',
    from: 'flask-gateway',
    to: 'matching-engine',
    label: 'Rooms & Lobbies',
    kind: 'internal',
  },
  {
    id: 'edge-api-matching',
    from: 'json-polling-api',
    to: 'matching-engine',
    label: 'Swipes, Undo & Votes',
    kind: 'internal',
  },
  {
    id: 'edge-web-media',
    from: 'flask-gateway',
    to: 'media-coordinator',
    label: 'Auto-Sync & /media/*',
    kind: 'internal',
  },
  {
    id: 'edge-matching-rustydb',
    from: 'matching-engine',
    to: 'rustydb-wire',
    label: 'BEGIN/COMMIT :3307',
    kind: 'tls-wire',
  },
  {
    id: 'edge-media-rustydb',
    from: 'media-coordinator',
    to: 'rustydb-wire',
    label: 'Cache Movies & Runs',
    kind: 'tls-wire',
  },
  {
    id: 'edge-media-upstream',
    from: 'media-coordinator',
    to: 'media-servers',
    label: 'Header-Auth Fetch',
    kind: 'media-api',
  },
];

export const TEST_SUITE_DATA: TestSuiteItem[] = [
  {
    id: 'unit-identity',
    file: 'tests/unit/test_identity.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 6,
    coverageFocus:
      'Display-name trimming & length bounds, anonymous participant UUID creation/reuse, active membership rename propagation, and signed cookie persistence.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_identity.py',
  },
  {
    id: 'unit-matching',
    file: 'tests/unit/test_matching.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 10,
    coverageFocus:
      'Frozen session eligibility, saved card restoration on refresh, unanimous match creation, late-joiner isolation, skip veto, duplicate/idempotency handling, and unanimous finish votes.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_matching.py',
  },
  {
    id: 'unit-plex-jellyfin',
    file: 'tests/unit/test_plex.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 15,
    coverageFocus:
      'Plex XML & Jellyfin JSON metadata normalization, header-only token isolation, image proxy streaming, cross-process file lock, single-worker Gunicorn startup sync, and /health sync reporting.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_plex.py',
  },
  {
    id: 'unit-rooms',
    file: 'tests/unit/test_rooms.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 11,
    coverageFocus:
      'Room creation, invite validation, duplicate active display-name rejection, owner-only archive/settings, frozen candidate pools, discovery tiers, and 25/25/50 weighted slider normalization.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_rooms.py',
  },
  {
    id: 'unit-security-routes',
    file: 'tests/unit/test_security_and_routes.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 10,
    coverageFocus:
      'Weak SECRET_KEY & placeholder password rejection, CSRF enforcement on JSON mutations, room authorization, session invite rate limiting, CSP/security headers, quick-join, and private SVG QR rendering.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_security_and_routes.py',
  },
  {
    id: 'unit-transactions',
    file: 'tests/unit/test_transactions.py',
    category: 'python-unit',
    runner: 'pytest',
    testCount: 2,
    coverageFocus:
      'Full-operation transaction replay on RustyDB Serialization conflict and bounded retry exhaustion behavior.',
    requiresLiveDb: false,
    command: 'pytest tests/unit/test_transactions.py',
  },
  {
    id: 'integration-concurrent-match',
    file: 'tests/integration/test_concurrent_match.py',
    category: 'rustydb-integration',
    runner: 'pytest',
    testCount: 1,
    coverageFocus:
      'Concurrent final-member like swipes racing against a live TLS RustyDB server to verify exactly one match row is committed.',
    requiresLiveDb: true,
    command: 'MATCHARR_RUSTYDB_INTEGRATION=1 pytest tests/integration/test_concurrent_match.py',
  },
  {
    id: 'integration-full-workflow',
    file: 'tests/integration/test_full_workflow.py',
    category: 'rustydb-integration',
    runner: 'pytest',
    testCount: 4,
    coverageFocus:
      'End-to-end two-person room/swipe/match workflow, stale cookie participant restoration, quick-join link onboarding, and lobby bonus picks + undo + final vote + session deletion.',
    requiresLiveDb: true,
    command: 'MATCHARR_RUSTYDB_INTEGRATION=1 pytest tests/integration/test_full_workflow.py',
  },
  {
    id: 'integration-migrations',
    file: 'tests/integration/test_migrations.py',
    category: 'rustydb-integration',
    runner: 'pytest',
    testCount: 1,
    coverageFocus:
      'Applies migrations 001, 002, and 003 sequentially against a real RustyDB wire instance and verifies idempotent re-runs.',
    requiresLiveDb: true,
    command: 'MATCHARR_RUSTYDB_INTEGRATION=1 pytest tests/integration/test_migrations.py',
  },
  {
    id: 'integration-rustydb-wire',
    file: 'tests/integration/test_rustydb_wire.py',
    category: 'rustydb-integration',
    runner: 'pytest',
    testCount: 1,
    coverageFocus:
      'Validates binary-parameter writes, text-protocol reads, BEGIN/COMMIT/ROLLBACK semantics, and TLS wire connectivity on RustyDB :3307.',
    requiresLiveDb: true,
    command: 'MATCHARR_RUSTYDB_INTEGRATION=1 pytest tests/integration/test_rustydb_wire.py',
  },
  {
    id: 'js-room-sync',
    file: 'tests/javascript/room-sync.test.js',
    category: 'js-unit',
    runner: 'node --test',
    testCount: 2,
    coverageFocus:
      'Multi-device match queue acknowledgement across page refreshes and automatic transition to final voting even with an open match dialog or backgrounded tab.',
    requiresLiveDb: false,
    command: 'npm test',
  },
  {
    id: 'js-swipe-logic',
    file: 'tests/javascript/swipe-logic.test.js',
    category: 'js-unit',
    runner: 'node --test',
    testCount: 6,
    coverageFocus:
      'Arrow-key repeat suppression, horizontal distance & velocity thresholds, gesture cancellation, duplicate-input gating, and LAN-phone fallback idempotency UUID generation.',
    requiresLiveDb: false,
    command: 'npm test',
  },
];

export const TRADEOFFS_DATA: TradeoffItem[] = [
  {
    id: 'polling-vs-websockets',
    dimension: 'Live Room Synchronization',
    implementedApproach: '750 ms JSON polling with visibility/online wake triggers and private, no-store headers',
    benefit:
      'Runs statelessly across multi-worker Gunicorn processes and standard reverse proxies without sticky WebSocket routing or Redis pub/sub.',
    tradeoff:
      'Incurs lightweight periodic HTTP GET polling overhead while room, swipe, or final-vote tabs are open (optional SSE/WebSockets is on the roadmap).',
    category: 'sync',
    sourcePath: 'app/static/js/room-status.js',
  },
  {
    id: 'startup-filelock-sync',
    dimension: 'Library Metadata Refresh',
    implementedApproach: 'First-request background daemon sync guarded by cross-process OS file locks',
    benefit:
      'Container readiness is never blocked by slow media servers, and overlapping Gunicorn worker, web, or CLI syncs are safely skipped.',
    tradeoff:
      'Ongoing refreshes after startup are triggered manually from a room or CLI until periodic scheduled sync is added.',
    category: 'sync',
    sourcePath: 'app/plex/coordinator.py',
  },
  {
    id: 'rustydb-exclusive-storage',
    dimension: 'Database Engine Coupling',
    implementedApproach: 'Dedicated RustyDB MySQL-wire client over verified TLS :3307 with zero SQLite/Postgres fallback',
    benefit:
      'Eliminates dialect drift and ORM abstraction leaks; CI tests run against the exact digest-pinned RustyDB container used in production.',
    tradeoff:
      'Requires running RustyDB with TLS enabled, and the pinned ghcr.io/ipandral/rustydb image requires a Linux AMD64 host or emulation.',
    category: 'storage',
    sourcePath: 'app/database/rustydb.py',
  },
  {
    id: 'rustydb-wire-protocol-split',
    dimension: 'RustyDB v0.3 Wire Decoding',
    implementedApproach: 'Prepared binary parameters for writes, text-result dictionary cursors for reads, and fixed TRUE/FALSE SQL literals for trusted booleans',
    benefit:
      'Sidesteps RustyDB v0.3.0-beta prepared numeric/joined-wildcard metadata quirks and Connector/Python integer-encoded booleans while keeping all user data parameter-bound.',
    tradeoff:
      'Avoids recursive CTEs, window functions, cascades, and native UUID/JSON column types in favor of explicit Python-managed SQL.',
    category: 'storage',
    sourcePath: 'app/database/rustydb.py',
  },
  {
    id: 'frozen-session-snapshots',
    dimension: 'Session Membership & Pool Mutability',
    implementedApproach: 'Freezes eligible session_members and ordered session_movies (+ lobby bonus picks) when the lobby launches',
    benefit:
      'Makes unanimous consensus (likes === eligible_count) mathematically deterministic so late joiners or room filter edits cannot move the goalposts mid-swipe.',
    tradeoff:
      'Visitors who join a room after a session has already started wait for the next session (though owners can remove abandoned members).',
    category: 'matching',
    sourcePath: 'app/rooms/services.py',
  },
  {
    id: 'unanimous-match-undo-guard',
    dimension: 'Consensus Rule & Swipe Undo',
    implementedApproach: 'Strict unanimous like requirement with non-matching undo and post-session ranked final vote',
    benefit:
      'Guarantees nobody in the room gets vetoed into watching a skipped movie, and prevents a confirmed group match from disappearing retroactively via undo.',
    tradeoff:
      'Large rooms naturally produce fewer unanimous matches, mitigated by bonus lobby picks, early finish votes, and final-vote tie-breakers.',
    category: 'matching',
    sourcePath: 'app/matching/services.py',
  },
  {
    id: 'cookie-uuid-identity',
    dimension: 'Participant Identity Model',
    implementedApproach: 'Zero-account display names backed by signed HttpOnly session cookie UUIDs',
    benefit:
      'Friends on living-room phones scan a QR code, type a first name, and start swiping in seconds with zero passwords or email collection.',
    tradeoff:
      'Clearing browser cookies permanently disconnects that browser from its previous anonymous participant UUID.',
    category: 'security',
    sourcePath: 'app/identity/services.py',
  },
  {
    id: 'proxied-artwork-and-invite-throttling',
    dimension: 'Credential Isolation & Invite Protection',
    implementedApproach: 'Server-streamed /media/* image proxy and session-scoped invalid-invite throttling (8 tries / 300s)',
    benefit:
      'PLEX_TOKEN and JELLYFIN_API_KEY never appear in HTML, image URLs, or browser network tabs, even on untrusted guest devices.',
    tradeoff:
      'Flask streams poster bytes (mitigated by 24h browser Cache-Control), and public-internet deployments should add reverse-proxy IP rate limiting.',
    category: 'security',
    sourcePath: 'app/plex/routes.py',
  },
];

export const QUICKSTART_TABS: QuickStartTab[] = [
  {
    id: 'docker-compose',
    label: 'Docker Compose',
    badge: 'Recommended',
    summary:
      'Deploy Matcharr with its digest-pinned RustyDB wire server over internal TLS. Only port 5000 on 127.0.0.1 is published by default.',
    steps: [
      {
        title: '1. Copy .env.example and generate two independent 32-byte secrets',
        note: 'Use the first random hex value for SECRET_KEY and the second for RUSTYDB_PASSWORD.',
        code: `cp .env.example .env
python -c "import secrets; print(secrets.token_hex(32))"
python -c "import secrets; print(secrets.token_hex(32))"`,
      },
      {
        title: '2. Generate the private RustyDB CA and server TLS certificate',
        note: 'On Linux hosts, grant container UID 1000 read access to server.key while keeping mode 0600.',
        code: `bash scripts/generate-rustydb-tls.sh ./rustydb-tls
sudo chown 1000 ./rustydb-tls/server.key
chmod 0600 ./rustydb-tls/server.key`,
      },
      {
        title: '3. Pull images, launch the stack, and verify /health',
        note: 'Matcharr waits for RustyDB health, runs flask db-migrate automatically, and boots Gunicorn.',
        code: `docker compose pull
docker compose up -d
curl --fail http://127.0.0.1:5000/health`,
      },
    ],
  },
  {
    id: 'plex-setup',
    label: 'Plex Setup',
    badge: 'Port 32400',
    summary:
      'Connect Matcharr to a Plex Media Server movie library. Tokens stay server-side and are sent exclusively via X-Plex-Token headers.',
    steps: [
      {
        title: '1. Configure Plex connection variables in .env',
        note: 'Use host.docker.internal if Plex runs on the Docker Desktop host, or your LAN IP on Linux.',
        code: `MEDIA_SERVER_TYPE=plex
PLEX_URL=http://192.168.1.100:32400
PLEX_TOKEN=replace-with-your-x-plex-token
PLEX_LIBRARY_ID=1
PLEX_LIBRARY_NAME=Movies
PLEX_TIMEOUT=10`,
      },
      {
        title: '2. Discover your numeric PLEX_LIBRARY_ID (if different from 1)',
        note: 'Inspect the Directory element for your movie section and copy its numeric key.',
        code: `curl -H "X-Plex-Token: $PLEX_TOKEN" http://192.168.1.100:32400/library/sections`,
      },
      {
        title: '3. Trigger an immediate library sync (or let first request auto-sync)',
        code: `docker compose exec matcharr flask --app run.py media-sync`,
      },
    ],
  },
  {
    id: 'jellyfin-setup',
    label: 'Jellyfin Setup',
    badge: 'Port 8096',
    summary:
      'Connect Matcharr to Jellyfin using an administrator API key and target user ID for library visibility and watched state.',
    steps: [
      {
        title: '1. Configure Jellyfin variables in .env',
        note: 'Leave JELLYFIN_LIBRARY_ID blank to resolve the library automatically by JELLYFIN_LIBRARY_NAME.',
        code: `MEDIA_SERVER_TYPE=jellyfin
JELLYFIN_URL=http://192.168.1.100:8096
JELLYFIN_API_KEY=replace-with-dashboard-api-key
JELLYFIN_USER_ID=replace-with-jellyfin-user-id
JELLYFIN_LIBRARY_ID=
JELLYFIN_LIBRARY_NAME=Movies
JELLYFIN_TIMEOUT=10`,
      },
      {
        title: '2. Optional: Query Jellyfin users & views via MediaBrowser header',
        code: `curl -H 'Authorization: MediaBrowser Token="YOUR_API_KEY"' http://192.168.1.100:8096/Users`,
      },
      {
        title: '3. Run a Jellyfin library sync into RustyDB',
        code: `docker compose exec matcharr flask --app run.py media-sync`,
      },
    ],
  },
  {
    id: 'local-python',
    label: 'Local Python 3.15',
    badge: 'Dev Setup',
    summary:
      'Run Flask directly in a Python 3.15 virtual environment connected to a TLS-enabled RustyDB server.',
    steps: [
      {
        title: '1. Create a Python 3.15 virtual environment and install dependencies',
        code: `python3.15 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt`,
      },
      {
        title: '2. Export required secrets, RustyDB TLS CA path, and HTTP dev cookie flag',
        note: 'Keep MATCHARR_SECURE_COOKIES=true in production behind HTTPS; set false only for plain-HTTP localhost.',
        code: `export SECRET_KEY="$(python -c 'import secrets; print(secrets.token_hex(32))')"
export RUSTYDB_HOST="localhost"
export RUSTYDB_WIRE_PORT="3307"
export RUSTYDB_USERNAME="matcharr"
export RUSTYDB_PASSWORD="your-rustydb-password"
export RUSTYDB_TLS_CA="./rustydb-tls/ca.crt"
export MATCHARR_SECURE_COOKIES="false"`,
      },
      {
        title: '3. Apply SQL migrations, sync movies, and start Flask',
        code: `flask --app run.py db-migrate
flask --app run.py media-sync
flask --app run.py run --debug`,
      },
    ],
  },
  {
    id: 'run-tests',
    label: 'Run Tests',
    badge: '69 Tests',
    summary:
      'Execute all 54 Python unit tests, 8 Node.js client tests, and 7 live RustyDB MySQL-wire integration tests.',
    steps: [
      {
        title: '1. Run the 54 fast Python unit tests (no live database required)',
        note: 'Unit suites use deterministic scripted connections and fakes—never SQLite.',
        code: `pytest`,
      },
      {
        title: '2. Run the 8 vanilla JavaScript gesture & room-sync tests',
        code: `npm test`,
      },
      {
        title: '3. Run the 7 live RustyDB wire-protocol integration tests',
        note: 'Requires a live TLS-enabled RustyDB instance configured via RUSTYDB_* environment variables.',
        code: `MATCHARR_RUSTYDB_INTEGRATION=1 pytest -m integration`,
      },
    ],
  },
];

export const ENV_VARS_DATA: EnvVarEntry[] = [
  {
    name: 'SECRET_KEY',
    defaultValue: '(none)',
    required: 'Required',
    category: 'Core',
    description:
      'Flask session & CSRF signing secret. Must be a random string of at least 32 characters (validated at app startup).',
  },
  {
    name: 'MATCHARR_SECURE_COOKIES',
    defaultValue: 'true',
    required: 'Optional',
    category: 'Core',
    description:
      'Sets the Secure flag on signed HttpOnly SameSite=Lax session cookies. Set false only for plain-HTTP local testing.',
  },
  {
    name: 'MATCHARR_PUBLIC_URL',
    defaultValue: '""',
    required: 'Optional',
    category: 'Core',
    description:
      'Canonical external base URL (e.g. https://matcharr.example.com) used when generating quick-join links and SVG QR codes behind a reverse proxy.',
  },
  {
    name: 'MATCHARR_MAX_REQUEST_BYTES',
    defaultValue: '1048576',
    required: 'Optional',
    category: 'Core',
    description:
      'Maximum allowed HTTP request body size in bytes (Flask MAX_CONTENT_LENGTH, default 1 MiB).',
  },
  {
    name: 'MEDIA_SERVER_TYPE',
    defaultValue: 'plex',
    required: 'Optional',
    category: 'Core',
    description:
      'Selects the active media server adapter: either "plex" (default) or "jellyfin" (validated on startup).',
  },
  {
    name: 'MATCHARR_AUTO_SYNC',
    defaultValue: 'true',
    required: 'Optional',
    category: 'Core',
    description:
      'Launches one non-blocking background media sync after the running app receives its first HTTP request.',
  },
  {
    name: 'MATCHARR_SYNC_LOCK_PATH',
    defaultValue: '"" (scoped temp file)',
    required: 'Optional',
    category: 'Core',
    description:
      'Optional custom filesystem path for the cross-worker fcntl/msvcrt media sync lockfile.',
  },
  {
    name: 'RUSTYDB_HOST',
    defaultValue: 'rustydb',
    required: 'Optional',
    category: 'RustyDB',
    description:
      'Hostname or IP of the RustyDB server. Must match a SAN/CN entry on the RustyDB server TLS certificate.',
  },
  {
    name: 'RUSTYDB_WIRE_PORT',
    defaultValue: '3307',
    required: 'Optional',
    category: 'RustyDB',
    description:
      'TCP port for RustyDB’s TLS-enabled MySQL wire protocol listener.',
  },
  {
    name: 'RUSTYDB_USERNAME',
    defaultValue: 'matcharr',
    required: 'Optional',
    category: 'RustyDB',
    description:
      'Database username authenticated via caching_sha2_password over the MySQL wire protocol.',
  },
  {
    name: 'RUSTYDB_PASSWORD',
    defaultValue: '(none)',
    required: 'Required',
    category: 'RustyDB',
    description:
      'Shared RustyDB wire password. Startup rejects empty or placeholder values outside test mode.',
  },
  {
    name: 'RUSTYDB_TLS_CA',
    defaultValue: '/tls/ca.crt (Compose)',
    required: 'Required',
    category: 'RustyDB',
    description:
      'Filesystem path to the PEM CA certificate bundle used to verify RustyDB’s server certificate and hostname.',
  },
  {
    name: 'RUSTYDB_CONNECT_TIMEOUT',
    defaultValue: '5',
    required: 'Optional',
    category: 'RustyDB',
    description:
      'Connection timeout in seconds for mysql-connector-python when opening RustyDB wire sessions.',
  },
  {
    name: 'MATCHARR_RUSTYDB_INTEGRATION',
    defaultValue: '0',
    required: 'Optional',
    category: 'RustyDB',
    description:
      'Set to "1" when running pytest -m integration against a live TLS RustyDB instance.',
  },
  {
    name: 'PLEX_URL',
    defaultValue: '""',
    required: 'Plex',
    category: 'Plex',
    description:
      'Base URL of your Plex Media Server reachable from the Matcharr process/container (e.g. http://192.168.1.100:32400 in .env.example).',
  },
  {
    name: 'PLEX_TOKEN',
    defaultValue: '""',
    required: 'Plex',
    category: 'Plex',
    description:
      'Server-only X-Plex-Token credential used to query movie XML metadata and proxy poster/background images.',
  },
  {
    name: 'PLEX_LIBRARY_ID',
    defaultValue: '1',
    required: 'Plex',
    category: 'Plex',
    description:
      'Numeric library section key from Plex /library/sections corresponding to your Movies library.',
  },
  {
    name: 'PLEX_LIBRARY_NAME',
    defaultValue: 'Movies',
    required: 'Plex',
    category: 'Plex',
    description:
      'Human-readable Plex movie library title.',
  },
  {
    name: 'PLEX_TIMEOUT',
    defaultValue: '10',
    required: 'Plex',
    category: 'Plex',
    description:
      'HTTP request timeout in seconds for Plex metadata and image streaming calls.',
  },
  {
    name: 'JELLYFIN_URL',
    defaultValue: '""',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'Base URL of your Jellyfin server including any base path such as /jellyfin (e.g. http://192.168.1.100:8096 in .env.example).',
  },
  {
    name: 'JELLYFIN_API_KEY',
    defaultValue: '""',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'Server-only Jellyfin API key sent in Authorization: MediaBrowser Token="..." headers.',
  },
  {
    name: 'JELLYFIN_USER_ID',
    defaultValue: '""',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'Jellyfin user GUID whose library visibility and watched/play-count status Matcharr reads.',
  },
  {
    name: 'JELLYFIN_LIBRARY_ID',
    defaultValue: '""',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'Optional explicit Jellyfin library Item ID; when blank, Matcharr resolves it automatically via JELLYFIN_LIBRARY_NAME.',
  },
  {
    name: 'JELLYFIN_LIBRARY_NAME',
    defaultValue: 'Movies',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'Case-insensitive Jellyfin user View name matched when JELLYFIN_LIBRARY_ID is left blank.',
  },
  {
    name: 'JELLYFIN_TIMEOUT',
    defaultValue: '10',
    required: 'Jellyfin',
    category: 'Jellyfin',
    description:
      'HTTP request timeout in seconds for Jellyfin REST and image proxy requests.',
  },
  {
    name: 'MATCHARR_TRANSACTION_RETRIES',
    defaultValue: '3',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Maximum attempts in run_transaction before surfacing a RustyDB Serialization conflict.',
  },
  {
    name: 'MATCHARR_POLL_INTERVAL_MS',
    defaultValue: '750',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Client polling interval in milliseconds for live room lobby, swipe progress, match, and final-vote updates.',
  },
  {
    name: 'MATCHARR_INVITE_CODE_LENGTH',
    defaultValue: '8',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Character length of generated room invite codes (minimum enforced length is 6).',
  },
  {
    name: 'MATCHARR_INVITE_ATTEMPTS',
    defaultValue: '8',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Maximum invalid invite-code submissions permitted per browser session within the throttling window.',
  },
  {
    name: 'MATCHARR_INVITE_WINDOW_SECONDS',
    defaultValue: '300',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Rolling window duration in seconds (default 5 minutes) for invalid-invite rate limiting.',
  },
  {
    name: 'MATCHARR_SWIPE_DISTANCE_THRESHOLD',
    defaultValue: '100',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Horizontal pointer drag distance in pixels required to commit a like or skip swipe gesture.',
  },
  {
    name: 'MATCHARR_SWIPE_VELOCITY_THRESHOLD',
    defaultValue: '0.5',
    required: 'Optional',
    category: 'Matching & Polling',
    description:
      'Pointer flick velocity threshold (px/ms) allowing fast short swipes to commit cleanly.',
  },
  {
    name: 'MATCHARR_IMAGE',
    defaultValue: 'ghcr.io/ipandral/matcharr:latest',
    required: 'Compose',
    category: 'Docker',
    description:
      'Container image tag pulled by docker-compose.yml (pin to a release tag such as ghcr.io/ipandral/matcharr:1.3.0 if desired).',
  },
  {
    name: 'MATCHARR_BIND_ADDRESS',
    defaultValue: '127.0.0.1',
    required: 'Compose',
    category: 'Docker',
    description:
      'Host network interface bound by Docker Compose for port publishing (loopback by default for reverse-proxy deployments).',
  },
  {
    name: 'MATCHARR_PORT',
    defaultValue: '5000',
    required: 'Compose',
    category: 'Docker',
    description:
      'Host TCP port mapped to Gunicorn’s container port 5000 in docker-compose.yml.',
  },
  {
    name: 'RUSTYDB_TLS_DIR',
    defaultValue: './rustydb-tls',
    required: 'Compose',
    category: 'Docker',
    description:
      'Host directory containing ca.crt, server.crt, and server.key bind-mounted read-only into Compose services.',
  },
];

export const API_ENDPOINTS_DATA: ApiEndpointEntry[] = [
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/status',
    group: 'JSON API',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Live room snapshot returning active session, members, lobby state, ready flags, bonus suggestions, matches, and optional tracked_session status.',
    contract: '200 JSON { room_id, session, members, matches, progress, lobby, lobby_members, suggestions, tracked_session }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/members',
    group: 'JSON API',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Lists room members with display names, owner/member roles, and active status.',
    contract: '200 JSON { members: [{ display_name, role, active }] }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/sessions/<session_id>/status',
    group: 'JSON API',
    auth: 'Session Cookie + Frozen Eligible Member',
    description:
      'Polls active or completed selection-session progress, per-member decided counts, finish votes, and match cards.',
    contract: '200 JSON { session, progress, matches, members }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/sessions/<session_id>/next-movie',
    group: 'JSON API',
    auth: 'Session Cookie + Frozen Eligible Member',
    description:
      'Fetches (and persists in session_member_state) the participant’s current unswiped movie card so refreshes resume seamlessly.',
    contract: '200 JSON { movie: { id, title, poster_url, ... } | null, progress }',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/sessions/<session_id>/swipes',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Eligible Member',
    description:
      'Records an idempotent like or skip decision, creates a match on unanimous likes with zero skips, and auto-completes when all cards are decided.',
    contract: 'Body { movie_id, decision, idempotency_key } -> 200 JSON { success, matched, session_completed, next_movie_available, progress, match? }',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/sessions/<session_id>/undo',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Eligible Member',
    description:
      'Deletes the participant’s most recent swipe in an active session and restores current_movie_id; returns 409 if the swipe already matched.',
    contract: '200 JSON { success: true, undone: { movie_id, decision }, progress } | 409 Conflict',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/sessions/<session_id>/finish-vote',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Eligible Member',
    description:
      'Records an early-completion vote; transitions selection_sessions.status to completed once every eligible member votes.',
    contract: '200 JSON { success: true, completed, finish_votes, eligible_members }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/sessions/<session_id>/matches',
    group: 'JSON API',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Lists confirmed unanimous matches for a session ordered by audience rating, critic rating, and match timestamp.',
    contract: '200 JSON { matches: [{ id, movie_id, title, poster_url, url, ... }] }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/sessions/<session_id>/results',
    group: 'JSON API',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Computes ranked final-vote standings across session matches and declares winner once all eligible votes are cast without a top tie.',
    contract: '200 JSON { matches, votes_cast, eligible_members, current_vote, winner }',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/sessions/<session_id>/final-vote',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Completed Eligible Member',
    description:
      'Inserts or updates a participant’s final vote among a completed session’s unanimous matches (supports tie-break re-voting).',
    contract: 'Body { match_id } -> 200 JSON { success: true, matches, votes_cast, eligible_members, current_vote, winner }',
  },
  {
    method: 'GET',
    path: '/api/rooms/<room_id>/lobbies/<lobby_id>/movie-search',
    group: 'JSON API',
    auth: 'Session Cookie + Lobby Member',
    description:
      'Searches cached movies from the active media provider by title substring (minimum 2 chars, up to 12 results) for bonus picks.',
    contract: 'Query ?q=<term> -> 200 JSON { movies: [{ id, title, release_year }] }',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/lobbies/<lobby_id>/suggestions',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Lobby Member',
    description:
      'Adds a bonus movie suggestion to the pre-session lobby and resets the member’s ready state.',
    contract: 'Body { movie_id } -> 200 JSON { success: true }',
  },
  {
    method: 'POST',
    path: '/api/rooms/<room_id>/lobbies/<lobby_id>/ready',
    group: 'JSON API',
    auth: 'Session Cookie + X-CSRF-Token + Lobby Member',
    description:
      'Marks the calling lobby member ready so the room owner can launch the frozen session once everyone is ready.',
    contract: '200 JSON { success: true, all_ready, members }',
  },
  {
    method: 'GET',
    path: '/health',
    group: 'Media & Health',
    auth: 'Public (Container & Reverse-Proxy Healthcheck)',
    description:
      'Pings RustyDB via SELECT @@version and returns the latest plex_sync_runs telemetry without exposing credentials or host IPs.',
    contract: '200 OK | 503 Service Unavailable JSON { status, database, media_server, media_last_sync, plex_last_sync }',
  },
  {
    method: 'GET',
    path: '/media/poster/<movie_id>',
    group: 'Media & Health',
    auth: 'Session Cookie (Participant Identity)',
    description:
      'Streams movie poster artwork in 64 KB chunks from Plex or Jellyfin using server-side authentication headers.',
    contract: '200 image/* (Cache-Control: private, max-age=86400) | 401 | 404 | 502',
  },
  {
    method: 'GET',
    path: '/media/background/<movie_id>',
    group: 'Media & Health',
    auth: 'Session Cookie (Participant Identity)',
    description:
      'Streams movie backdrop/fanart image in 64 KB chunks without exposing media server tokens.',
    contract: '200 image/* (Cache-Control: private, max-age=86400) | 401 | 404 | 502',
  },
  {
    method: 'POST',
    path: '/media/sync',
    group: 'Media & Health',
    auth: 'Session Cookie + Form CSRF Token',
    description:
      'Triggers a non-overlapping manual Plex or Jellyfin library refresh from the web UI (legacy alias: POST /plex/sync).',
    contract: '302 Redirect with flash status (reports existing run if lock is held)',
  },
  {
    method: 'GET/POST',
    path: '/join/<invite_code>',
    group: 'Web & Rooms',
    auth: 'Bearer Invite Link / QR Code (+ CSRF on POST)',
    description:
      'One-step quick-join route allowing new mobile visitors to enter a display name, mint an anonymous identity, and join the room immediately.',
    contract: 'GET 200 HTML | POST 302 -> /rooms/<room_id> (404 if archived/invalid)',
  },
  {
    method: 'GET',
    path: '/rooms/<room_id>/invite-qr.svg',
    group: 'Web & Rooms',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Generates a private, uncached vector SVG QR code encoding the room’s /join/<invite_code> quick-join URL.',
    contract: '200 image/svg+xml (Cache-Control: private, no-store)',
  },
  {
    method: 'POST',
    path: '/rooms/<room_id>/sessions',
    group: 'Web & Rooms',
    auth: 'Session Cookie + Form CSRF + Room Owner',
    description:
      'Validates discovery filters and 0–100 weighted mix sliders, then opens a pre-session room_lobbies entry for active room members.',
    contract: '302 Redirect -> /rooms/<room_id>',
  },
  {
    method: 'POST',
    path: '/rooms/<room_id>/lobbies/<lobby_id>/start',
    group: 'Web & Rooms',
    auth: 'Session Cookie + Form CSRF + Room Owner (All Ready)',
    description:
      'Verifies all lobby members are ready, freezes eligible members + weighted pool + bonus suggestions into a new session, and removes the lobby.',
    contract: '302 Redirect -> /rooms/<room_id>/swipe?session_id=<id>',
  },
  {
    method: 'POST',
    path: '/rooms/<room_id>/sessions/<session_id>/finish',
    group: 'Web & Rooms',
    auth: 'Session Cookie + Form CSRF + Room Owner',
    description:
      'Allows the room owner to complete an active selection session immediately and open final match voting (delete available via .../delete).',
    contract: '302 Redirect -> /rooms/<room_id>',
  },
  {
    method: 'GET',
    path: '/rooms/<room_id>/swipe',
    group: 'Web & Rooms',
    auth: 'Session Cookie + Active Room Member',
    description:
      'Renders the interactive card-swiping deck configured with server distance/velocity gesture thresholds (results at /rooms/<room_id>/matches).',
    contract: '200 HTML swipe.html (or 302 -> /rooms/<room_id> if no session)',
  },
];

export const CLI_AND_SCHEMA_DATA: CliAndSchemaEntry[] = [
  {
    kind: 'CLI',
    name: 'flask --app run.py db-migrate',
    target: 'app/__init__.py · app/database/migrations.py',
    description:
      'Bootstraps schema_migrations and applies each pending SQL file in migrations/ inside its own dedicated RustyDB connection and transaction.',
    details: [
      'Executed automatically by the container CMD before Gunicorn binds 0.0.0.0:5000',
      'Prints "Applied: <filenames>" or "Applied: none" when the schema is already current',
      'Strips SQL comment lines and executes semicolon-delimited DDL statements atomically per file',
    ],
  },
  {
    kind: 'CLI',
    name: 'flask --app run.py media-sync',
    target: 'app/plex/routes.py · app/plex/coordinator.py',
    description:
      'Runs an immediate, lock-coordinated movie metadata sync from the configured Plex or Jellyfin library into RustyDB.',
    details: [
      'Acquires both an in-process threading.Lock and an OS file lock (fcntl / msvcrt) to prevent overlap',
      'Upserts normalized movie rows and records run telemetry in plex_sync_runs',
      'Outputs "Received <N>; created <C>; updated <U>." on stdout',
    ],
  },
  {
    kind: 'CLI',
    name: 'flask --app run.py plex-sync',
    target: 'app/plex/routes.py',
    description:
      'Backwards-compatible CLI alias invoking the exact same MediaSyncCoordinator.run_now() workflow as media-sync.',
    details: [
      'Works identically whether MEDIA_SERVER_TYPE is set to plex or jellyfin',
      'Preserves compatibility with existing operator cron jobs and upgrade scripts',
    ],
  },
  {
    kind: 'Script',
    name: 'bash scripts/generate-rustydb-tls.sh [tls_dir]',
    target: 'scripts/generate-rustydb-tls.sh',
    description:
      'Generates a private 2048-bit RSA Certificate Authority and 365-day server certificate for RustyDB wire and HTTPS listeners.',
    details: [
      'Refuses to overwrite an existing certificate directory and cleans temporary keys on EXIT trap',
      'Issues server cert with CN=rustydb and subjectAltName=DNS:rustydb,DNS:localhost,IP:127.0.0.1',
      'Validates output with openssl verify -x509_strict -purpose sslserver -verify_hostname rustydb and sets server.key to 0600',
    ],
  },
  {
    kind: 'Migration',
    name: 'migrations/001_initial.sql',
    target: '11 Core Tables + 6 Indexes',
    description:
      'Establishes the RustyDB v0.3.0-beta core relational model using Python-generated UUID TEXT primary keys and RESTRICT foreign keys.',
    details: [
      'Tables (11): participants, movies, rooms, room_members, selection_sessions, session_members, session_movies, swipes, matches, match_members, plex_sync_runs',
      'Enforces UNIQUE (selection_session_id, participant_id, movie_id) and UNIQUE idempotency_key on swipes',
      'Enforces UNIQUE (selection_session_id, movie_id) on matches so concurrent transactions never duplicate a match',
    ],
  },
  {
    kind: 'Migration',
    name: 'migrations/002_session_state_and_finish_votes.sql',
    target: '2 Session State Tables + 2 Indexes',
    description:
      'Adds per-participant current card persistence across browser refreshes and unanimous early-finish voting.',
    details: [
      'Tables (2): session_member_state (tracks current_movie_id with FK to movies), session_finish_votes',
      'Enforces composite UNIQUE (selection_session_id, participant_id) on both tables with dedicated lookup indexes',
    ],
  },
  {
    kind: 'Migration',
    name: 'migrations/003_lobbies_undo_and_final_votes.sql',
    target: '4 Lobby & Final Vote Tables + 3 Indexes (17 Total SQL Tables)',
    description:
      'Introduces pre-session readiness lobbies, member bonus movie suggestions, and post-completion ranked final match voting.',
    details: [
      'Tables (4): room_lobbies, lobby_members, lobby_suggestions, session_final_votes',
      'Completes all 17 application tables across the 3 SQL migrations (tracked alongside schema_migrations)',
      'Supports idempotent final-vote updates per (selection_session_id, participant_id) for live tie-breaking',
    ],
  },
];

export const LIMITATIONS_AND_ROADMAP: LimitationEntry[] = [
  {
    title: 'Cookie-Bound Anonymous Identities',
    detail:
      'There are no usernames, emails, or passwords: clearing browser cookies permanently disconnects a device from its prior anonymous participant UUID (room owners can remove stale memberships so a display name can be reused).',
    category: 'Limitation',
    sourcePath: 'README.md',
  },
  {
    title: 'Trusted-Group Threat Model & Session Invite Throttling',
    detail:
      'Room invite codes act as bearer-like shared secrets and invalid-invite throttling (8 attempts per 300s) is browser-session scoped; public-facing deployments behind HTTPS should add reverse-proxy IP rate limiting.',
    category: 'Limitation',
    sourcePath: 'SECURITY.md',
  },
  {
    title: 'Local Server Popularity & Metadata Scope',
    detail:
      'Movie discovery relies exclusively on metadata synced from the configured Plex or Jellyfin server—popularity reflects local library view/play counts rather than external global trend feeds.',
    category: 'Limitation',
    sourcePath: 'README.md',
  },
  {
    title: 'Linux AMD64 RustyDB Container Requirement',
    detail:
      'RustyDB is mandatory (no SQLite or PostgreSQL fallback). While Matcharr publishes multi-arch amd64/arm64 images, the digest-pinned ghcr.io/ipandral/rustydb image is built for Linux AMD64 and requires an AMD64 host or emulation.',
    category: 'Limitation',
    sourcePath: 'README.md',
  },
  {
    title: 'Optional SSE / WebSockets Push Transport',
    detail:
      'Planned optional Server-Sent Events or WebSocket transport to complement the 750 ms JSON polling loop for instant room, match, and final-vote push notifications.',
    category: 'Roadmap',
    sourcePath: 'README.md',
  },
  {
    title: 'Browser Identity Transfer',
    detail:
      'Planned lightweight mechanism to transfer an existing participant identity across browsers or replacement phones without introducing full user accounts.',
    category: 'Roadmap',
    sourcePath: 'README.md',
  },
  {
    title: 'Scheduled Library Sync & Richer Media Server Hubs',
    detail:
      'Planned periodic background sync scheduling alongside richer Plex and Jellyfin collection/hub discovery sources.',
    category: 'Roadmap',
    sourcePath: 'README.md',
  },
  {
    title: 'Administrator Controls & Live Sandbox E2E Suites',
    detail:
      'Planned instance-level administrator controls and automated end-to-end test suites running against configured Plex and Jellyfin sandboxes.',
    category: 'Roadmap',
    sourcePath: 'README.md',
  },
];
