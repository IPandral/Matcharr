import { describe, expect, it } from 'vitest';
import {
  API_ENDPOINTS_DATA,
  ARCHITECTURE_EDGES,
  ARCHITECTURE_NODES,
  CAPABILITIES,
  CLI_AND_SCHEMA_DATA,
  ENV_VARS_DATA,
  HERO_SNIPPETS,
  KEY_METRICS,
  LIMITATIONS_AND_ROADMAP,
  QUICKSTART_TABS,
  TEST_SUITE_DATA,
  TRADEOFFS_DATA,
} from './matcharrData';

interface NodeFsModule {
  existsSync: (targetPath: string) => boolean;
}

interface NodePathModule {
  resolve: (...segments: string[]) => string;
}

function assertUniqueValues(values: string[], label: string): void {
  const unique = new Set(values);
  expect(unique.size, `Expected unique ${label}`).toBe(values.length);
}

describe('matcharrData dataset integrity', () => {
  it('ensures all exported collections are non-empty and have unique IDs/keys', () => {
    expect(KEY_METRICS.length).toBeGreaterThan(0);
    expect(HERO_SNIPPETS.length).toBeGreaterThan(0);
    expect(CAPABILITIES.length).toBeGreaterThan(0);
    expect(QUICKSTART_TABS.length).toBeGreaterThan(0);
    expect(ENV_VARS_DATA.length).toBeGreaterThan(0);
    expect(API_ENDPOINTS_DATA.length).toBeGreaterThan(0);
    expect(CLI_AND_SCHEMA_DATA.length).toBeGreaterThan(0);
    expect(LIMITATIONS_AND_ROADMAP.length).toBeGreaterThan(0);
    expect(TRADEOFFS_DATA.length).toBeGreaterThan(0);
    expect(TEST_SUITE_DATA.length).toBeGreaterThan(0);

    assertUniqueValues(
      KEY_METRICS.map((item) => item.label),
      'KEY_METRICS.label',
    );
    assertUniqueValues(
      HERO_SNIPPETS.map((item) => item.id),
      'HERO_SNIPPETS.id',
    );
    assertUniqueValues(
      CAPABILITIES.map((item) => item.id),
      'CAPABILITIES.id',
    );
    assertUniqueValues(
      QUICKSTART_TABS.map((item) => item.id),
      'QUICKSTART_TABS.id',
    );
    assertUniqueValues(
      ENV_VARS_DATA.map((item) => item.name),
      'ENV_VARS_DATA.name',
    );
    assertUniqueValues(
      API_ENDPOINTS_DATA.map((item) => `${item.method} ${item.path}`),
      'API_ENDPOINTS_DATA method+path',
    );
    assertUniqueValues(
      CLI_AND_SCHEMA_DATA.map((item) => item.name),
      'CLI_AND_SCHEMA_DATA.name',
    );
    assertUniqueValues(
      LIMITATIONS_AND_ROADMAP.map((item) => item.title),
      'LIMITATIONS_AND_ROADMAP.title',
    );
    assertUniqueValues(
      TRADEOFFS_DATA.map((item) => item.id),
      'TRADEOFFS_DATA.id',
    );
    assertUniqueValues(
      TEST_SUITE_DATA.map((item) => item.id),
      'TEST_SUITE_DATA.id',
    );
    assertUniqueValues(
      TEST_SUITE_DATA.map((item) => item.file),
      'TEST_SUITE_DATA.file',
    );
  });

  it('matches exact verified test suite totals: 69 tests across 12 files (54 python-unit, 7 rustydb-integration, 8 js-unit)', () => {
    expect(TEST_SUITE_DATA).toHaveLength(12);

    const totalTests = TEST_SUITE_DATA.reduce((sum, item) => sum + item.testCount, 0);
    expect(totalTests).toBe(69);

    const sumByCategory = (category: (typeof TEST_SUITE_DATA)[number]['category']) =>
      TEST_SUITE_DATA.filter((item) => item.category === category).reduce(
        (sum, item) => sum + item.testCount,
        0,
      );

    expect(sumByCategory('python-unit')).toBe(54);
    expect(sumByCategory('rustydb-integration')).toBe(7);
    expect(sumByCategory('js-unit')).toBe(8);
  });

  it('keeps all ARCHITECTURE_NODES inside the 860x420 SVG viewBox with zero overlap and valid edge endpoints', () => {
    const VIEWBOX_WIDTH = 860;
    const VIEWBOX_HEIGHT = 420;

    expect(ARCHITECTURE_NODES.length).toBeGreaterThan(0);
    expect(ARCHITECTURE_EDGES.length).toBeGreaterThan(0);

    assertUniqueValues(
      ARCHITECTURE_NODES.map((node) => node.id),
      'ARCHITECTURE_NODES.id',
    );
    assertUniqueValues(
      ARCHITECTURE_EDGES.map((edge) => edge.id),
      'ARCHITECTURE_EDGES.id',
    );

    for (const node of ARCHITECTURE_NODES) {
      expect(node.width).toBeGreaterThan(0);
      expect(node.height).toBeGreaterThan(0);
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(
        node.x + node.width,
        `Node '${node.id}' exceeds SVG width ${VIEWBOX_WIDTH}`,
      ).toBeLessThanOrEqual(VIEWBOX_WIDTH);
      expect(
        node.y + node.height,
        `Node '${node.id}' exceeds SVG height ${VIEWBOX_HEIGHT}`,
      ).toBeLessThanOrEqual(VIEWBOX_HEIGHT);
    }

    for (let i = 0; i < ARCHITECTURE_NODES.length; i += 1) {
      for (let j = i + 1; j < ARCHITECTURE_NODES.length; j += 1) {
        const a = ARCHITECTURE_NODES[i];
        const b = ARCHITECTURE_NODES[j];
        const overlaps =
          a.x < b.x + b.width &&
          a.x + a.width > b.x &&
          a.y < b.y + b.height &&
          a.y + a.height > b.y;

        expect(
          overlaps,
          `Architecture nodes '${a.id}' and '${b.id}' overlap in bounding boxes`,
        ).toBe(false);
      }
    }

    const nodeIds = new Set(ARCHITECTURE_NODES.map((node) => node.id));
    for (const edge of ARCHITECTURE_EDGES) {
      expect(
        nodeIds.has(edge.from),
        `Edge '${edge.id}' references missing 'from' node '${edge.from}'`,
      ).toBe(true);
      expect(
        nodeIds.has(edge.to),
        `Edge '${edge.id}' references missing 'to' node '${edge.to}'`,
      ).toBe(true);
      expect(edge.from).not.toBe(edge.to);
    }
  });

  it('verifies every referenced sourcePath, test file, and architecture sourceFile exists on disk in the repository', async () => {
    const fsSpecifier: string = 'node:fs';
    const pathSpecifier: string = 'node:path';
    const fs = (await import(/* @vite-ignore */ fsSpecifier)) as NodeFsModule;
    const path = (await import(/* @vite-ignore */ pathSpecifier)) as NodePathModule;
    const nodeProcess = (
      globalThis as unknown as { process: { cwd: () => string } }
    ).process;

    const repoRoot = path.resolve(nodeProcess.cwd(), '..');

    const referencedPaths: Array<{ origin: string; relativePath: string }> = [
      ...CAPABILITIES.map((item) => ({
        origin: `CAPABILITIES[${item.id}].sourcePath`,
        relativePath: item.sourcePath,
      })),
      ...TRADEOFFS_DATA.map((item) => ({
        origin: `TRADEOFFS_DATA[${item.id}].sourcePath`,
        relativePath: item.sourcePath,
      })),
      ...LIMITATIONS_AND_ROADMAP.map((item) => ({
        origin: `LIMITATIONS_AND_ROADMAP[${item.title}].sourcePath`,
        relativePath: item.sourcePath,
      })),
      ...TEST_SUITE_DATA.map((item) => ({
        origin: `TEST_SUITE_DATA[${item.id}].file`,
        relativePath: item.file,
      })),
      ...ARCHITECTURE_NODES.flatMap((node) =>
        node.sourceFiles.map((sourceFile) => ({
          origin: `ARCHITECTURE_NODES[${node.id}].sourceFiles`,
          relativePath: sourceFile.path,
        })),
      ),
    ];

    expect(referencedPaths.length).toBeGreaterThan(0);

    for (const entry of referencedPaths) {
      const fullPath = path.resolve(repoRoot, entry.relativePath);
      expect(
        fs.existsSync(fullPath),
        `Missing repository file on disk for ${entry.origin}: ${entry.relativePath} (resolved to ${fullPath})`,
      ).toBe(true);
    }
  });

  it('includes required security/TLS env vars and both Plex & Jellyfin media server settings', () => {
    const byName = new Map(ENV_VARS_DATA.map((entry) => [entry.name, entry]));

    for (const requiredVar of ['SECRET_KEY', 'RUSTYDB_PASSWORD', 'RUSTYDB_TLS_CA']) {
      const found = byName.get(requiredVar);
      expect(found, `Missing required env var ${requiredVar}`).toBeDefined();
      expect(found?.required).toBe('Required');
    }

    expect(byName.get('MEDIA_SERVER_TYPE')?.defaultValue).toBe('plex');
    expect(byName.get('MEDIA_SERVER_TYPE')?.required).toBe('Optional');
    expect(byName.get('PLEX_URL')?.category).toBe('Plex');
    expect(byName.get('JELLYFIN_URL')?.category).toBe('Jellyfin');
  });
});
