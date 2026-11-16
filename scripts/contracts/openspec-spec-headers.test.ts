/**
 * Cross-side contract: every `openspec/specs/<capability>/spec.md` carries the two sections the
 * `openspec validate` CLI requires — `## Purpose` and `## Requirements`. The `openspec` CLI is not
 * a project dependency (it is installed globally, `pnpm add -g @fission-ai/openspec`, per the
 * project's `/openspec-*` skills), so no workflow in THIS repository can invoke `openspec validate
 * --all` to gate a pull request. This static check reads the same two headers the CLI's validator
 * requires and is therefore the only automated guard against a spec silently losing one — without
 * it, `openspec validate --all` can drift red for 22 specs (or any other count) with nothing in CI
 * ever failing loudly about it.
 *
 * Neither side's own test runner can make this assertion honestly: a spec author has no test
 * runner of its own (a `spec.md` is prose, not code), and the `openspec` CLI's own test suite lives
 * outside this repository entirely and knows nothing about which capabilities THIS repo declares.
 *
 * Runner: `node --import tsx --test "scripts/contracts/**\/*.test.ts"` (pnpm test:contracts).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const SPECS_ROOT = path.join(REPO_ROOT, 'openspec/specs');

/** One entry per header the CLI requires — adding a third one is a one-line addition here. */
const REQUIRED_HEADERS = [
  // Top-level headers only — a "### Requirement: …" block must never satisfy this, so each regex
  // anchors to exactly two leading "#" characters followed by the literal word and nothing else.
  { name: '## Purpose', re: /^## Purpose\s*$/m },
  { name: '## Requirements', re: /^## Requirements\s*$/m },
];

/** Every `spec.md` directly under a capability directory in `openspec/specs/`. */
function listSpecFiles(): string[] {
  return fs
    .readdirSync(SPECS_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(SPECS_ROOT, entry.name, 'spec.md'))
    .filter((file) => fs.existsSync(file));
}

describe('openspec specs — every spec.md declares ## Purpose and ## Requirements', () => {
  const specFiles = listSpecFiles();
  // Read once per file, reused across every header check below.
  const specContents = new Map(specFiles.map((file) => [file, fs.readFileSync(file, 'utf8')]));

  it('found at least one spec.md to check (the check itself is not vacuous)', () => {
    assert.ok(
      specFiles.length > 0,
      `No spec.md files found under ${path.relative(REPO_ROOT, SPECS_ROOT)} — the glob below it is ` +
        'probably wrong, not the repository actually empty of specs.',
    );
  });

  for (const header of REQUIRED_HEADERS) {
    it(`every spec.md has a "${header.name}" section`, () => {
      const missing = specFiles
        .filter((file) => !header.re.test(specContents.get(file)!))
        .map((file) => path.relative(REPO_ROOT, file))
        .sort();

      assert.deepEqual(
        missing,
        [],
        `Spec(s) with no "${header.name}" section — "openspec validate --all" rejects each of ` +
          `these: ${missing.join(', ')}`,
      );
    });
  }
});
