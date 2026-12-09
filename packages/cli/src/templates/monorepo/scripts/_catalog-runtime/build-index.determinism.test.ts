import assert from 'node:assert/strict';
import { test } from 'node:test';

import { buildIndex, TOTAL_FILES_MODE, type IndexFields } from './build-index';
import type { ParsedFile } from './types';

// Minimal frontmatter shape for the fixtures: the index-relevant fields only.
interface TestFrontmatter extends IndexFields {}

// Builds a parsed-file fixture with a single rule. The rule id and the file's
// relativePath are distinct per fixture so ordering is observable in the output.
function makeFile(relativePath: string, ruleId: string, boundedContext: string): ParsedFile<TestFrontmatter> {
  return {
    filePath: `/abs/${relativePath}`,
    relativePath,
    frontmatter: {
      bounded_contexts: [boundedContext],
      aggregates: [`${boundedContext}/agg`],
      paths: [`backend/src/@app/${boundedContext}/**`],
      keywords: [boundedContext],
      last_updated: '2026-01-01',
    },
    rules: [
      {
        id: ruleId,
        title: `Title ${ruleId}`,
        state: 'active',
        severity: 'blocking',
        origin: 'test',
        body: '',
      },
    ],
  };
}

const readFields: (fm: TestFrontmatter) => { ok: true; fields: IndexFields } = (fm) => ({
  ok: true,
  fields: fm,
});

function build(parsed: ParsedFile<TestFrontmatter>[]) {
  const index = buildIndex<TestFrontmatter>({
    parsed,
    readFields,
    isFileInstalled: () => true,
    totalFilesMode: TOTAL_FILES_MODE.ALL_PARSED,
  });
  // `generatedAt` is a wall-clock stamp, intentionally excluded from the
  // reproducibility contract (the CI sync check ignores it too).
  const { generatedAt, ...rest } = index;
  void generatedAt;
  return rest;
}

// The regression guard for the non-deterministic-index bug: buildIndex must
// serialize identically regardless of the order in which files were parsed
// (that order comes from the filesystem/glob and is not stable across machines).
test('buildIndex output is independent of parsed-file order', () => {
  const a = makeFile('blueprint/zulu/business-rules/z.md', 'BR-ZULU-001', 'zulu');
  const b = makeFile('blueprint/alpha/business-rules/a.md', 'BR-ALPHA-001', 'alpha');
  const c = makeFile('blueprint/mike/business-rules/m.md', 'BR-MIKE-001', 'mike');

  const forward = build([a, b, c]);
  const shuffled = build([c, a, b]);
  const reversed = build([c, b, a]);

  assert.deepEqual(shuffled, forward);
  assert.deepEqual(reversed, forward);
});

// Also assert the ordering is the stable relativePath sort, not merely equal to
// some arbitrary run — so the canonical form is pinned, not just reproducible.
test('buildIndex orders byId by relativePath (alpha, mike, zulu)', () => {
  const a = makeFile('blueprint/zulu/business-rules/z.md', 'BR-ZULU-001', 'zulu');
  const b = makeFile('blueprint/alpha/business-rules/a.md', 'BR-ALPHA-001', 'alpha');
  const c = makeFile('blueprint/mike/business-rules/m.md', 'BR-MIKE-001', 'mike');

  const index = build([a, b, c]);

  assert.deepEqual(Object.keys(index.byId), ['BR-ALPHA-001', 'BR-MIKE-001', 'BR-ZULU-001']);
});
