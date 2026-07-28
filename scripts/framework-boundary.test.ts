/**
 * TDD spec for the framework/solution import boundary.
 *
 * Runner: `node --import tsx --test scripts/framework-boundary.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * While `aurora-core-back` lived in its own repository, "the framework cannot import solution
 * code" was guaranteed physically — there was no path from one to the other. Sharing a repository
 * removes that guarantee, so the constraint becomes a lint rule. This spec proves the rule is
 * actually wired into the package's own ESLint config, not merely written down somewhere.
 *
 * WHY THE PACKAGE'S CONFIG AND NOT THE BACKEND'S: the backend's lint script globs
 * `{src,apps,libs,test}/**` relative to `backend/`, so it never visits `packages/core-back/**`.
 * A rule declared there would evaluate nothing. See design.md D4 (corrected during apply).
 *
 * The fixture is written to a real file inside the package's `src/` because the config enables
 * `recommendedTypeChecked`: type-aware rules need the file to be part of the tsconfig project, so
 * a virtual `lintText` path would fail for reasons unrelated to the boundary. It is removed in a
 * `finally`.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.join(repoRoot, 'packages', 'core-back');

// ESLint is invoked as a CHILD PROCESS from the package directory, not through its Node API.
// The config chain ends in eslint-plugin-prettier, and Prettier resolves ITS plugins relative to
// `process.cwd()` — running the API in-process from the repo root makes that resolution fail on a
// plugin the root config declares. Spawning reproduces exactly what `pnpm --filter … lint` does.
const requireFromPackage = createRequire(path.join(packageRoot, 'package.json'));
const eslintBin = path.join(path.dirname(requireFromPackage.resolve('eslint/package.json')), 'bin', 'eslint.js');

interface LintMessage {
  ruleId: string | null;
  severity: number;
  message: string;
}

const FIXTURE_PATH = path.join(packageRoot, 'src', '__framework-boundary-fixture__.ts');

/** Lints `source` as a real file inside the package and returns every message it produced. */
const lintInPackage = (source: string): LintMessage[] => {
  fs.writeFileSync(FIXTURE_PATH, source);
  try {
    // eslint exits non-zero when it reports errors, which is the expected path here.
    const stdout = execFileSync(
      process.execPath,
      [eslintBin, '--no-fix', '--format', 'json', FIXTURE_PATH],
      { cwd: packageRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );

    return (JSON.parse(stdout)[0]?.messages ?? []) as LintMessage[];
  } catch (error) {
    const stdout = (error as { stdout?: string }).stdout ?? '';
    assert.ok(stdout.startsWith('['), `eslint produced no JSON report: ${String(error)}`);

    return (JSON.parse(stdout)[0]?.messages ?? []) as LintMessage[];
  } finally {
    fs.rmSync(FIXTURE_PATH, { force: true });
  }
};

after(() => {
  fs.rmSync(FIXTURE_PATH, { force: true });
});

describe('framework/solution import boundary', () => {
  it('rejects an import that reaches into the solution tree', () => {
    const messages = lintInPackage(
      `import { permissions } from '../../../backend/src/@app/iam/iam.seed';\n` +
        `export const usedSoTheImportIsNotElided = permissions;\n`,
    );

    const boundaryErrors = messages.filter(
      m => m.severity === 2 && m.ruleId === 'no-restricted-imports',
    );

    assert.ok(
      boundaryErrors.length > 0,
      `expected the package's ESLint config to reject an import of backend/src/@app, ` +
        `got: ${JSON.stringify(messages.map(m => ({ ruleId: m.ruleId, message: m.message })))}`,
    );
  });

  it('explains what to do instead, so the error is actionable', () => {
    const messages = lintInPackage(
      `import { permissions } from '../../../backend/src/@app/iam/iam.seed';\n` +
        `export const usedSoTheImportIsNotElided = permissions;\n`,
    );

    const boundaryError = messages.find(m => m.ruleId === 'no-restricted-imports');

    assert.ok(boundaryError, 'expected a no-restricted-imports error');
    assert.match(
      boundaryError.message,
      /framework|port|solution/i,
      'the message must name the constraint, not just say "restricted"',
    );
  });

  // The rule blocks the solution's PATH ALIASES too (`@app/*`, `@api/*`, `@bridges/*`,
  // `@config/*`), not only the relative `**/backend/src/**` escape. Without a case for them,
  // deleting all four alias patterns from the config would leave this file entirely green — and
  // an alias is the more likely way someone reaches solution code, since it is what every file in
  // `backend/src` already types.
  it('rejects an import that reaches into the solution tree through a path alias', () => {
    const messages = lintInPackage(
      `import { IamTag } from '@app/iam/tag';\n` + `export type UsedSoTheImportIsNotElided = IamTag;\n`,
    );

    const boundaryErrors = messages.filter(
      m => m.severity === 2 && m.ruleId === 'no-restricted-imports',
    );

    assert.ok(
      boundaryErrors.length > 0,
      `expected the package's ESLint config to reject the solution alias '@app/*', ` +
        `got: ${JSON.stringify(messages.map(m => ({ ruleId: m.ruleId, message: m.message })))}`,
    );
  });

  it('leaves imports internal to the package alone', () => {
    const messages = lintInPackage(
      `import { Crypt } from './domain/shared';\n` +
        `export const usedSoTheImportIsNotElided = Crypt;\n`,
    );

    const boundaryErrors = messages.filter(m => m.ruleId === 'no-restricted-imports');

    assert.equal(
      boundaryErrors.length,
      0,
      `an intra-package import must not be flagged, got: ${JSON.stringify(
        boundaryErrors.map(m => m.message),
      )}`,
    );
  });

  it('leaves third-party imports alone', () => {
    const messages = lintInPackage(
      `import { Injectable } from '@nestjs/common';\n` +
        `export const usedSoTheImportIsNotElided = Injectable;\n`,
    );

    const boundaryErrors = messages.filter(m => m.ruleId === 'no-restricted-imports');

    assert.equal(boundaryErrors.length, 0, 'a dependency import must not be flagged');
  });
});
