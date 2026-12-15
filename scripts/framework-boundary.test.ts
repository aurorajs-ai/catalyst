/**
 * TDD spec for the framework/solution import boundary.
 *
 * Runner: `node --import tsx --test scripts/framework-boundary.test.ts`
 * (executed from the repo root; tsx is a root devDependency)
 *
 * While `aurora-core-back` and `aurora-core-front` lived in their own repositories, "the framework
 * cannot import solution code" was guaranteed physically — there was no path from one to the
 * other. Sharing a repository removes that guarantee, so the constraint becomes a lint rule. This
 * spec proves the rule is actually wired into EACH package's own lint config, not merely written
 * down somewhere — one section per framework package, same constraint, different mechanism and
 * solution consumer:
 *
 *   packages/core-back  → backend/src/@app/**   (+ its path aliases: @app/*, @api/*, ...) — oxlint
 *                                                 (migrate-backend-to-nestjs-12-esm, task 9.4/9.5)
 *   packages/core-front → frontend/src/app/**   (frontend has no equivalent alias to a solution
 *                                                 tree, so only the relative-path escape applies) —
 *                                                 still ESLint (core-front is out of that change's
 *                                                 scope)
 *
 * WHY EACH PACKAGE'S OWN CONFIG AND NOT THE CONSUMER'S: the backend's lint script globs `src`/
 * `test` relative to `backend/`, and the frontend runs no ESLint at all in this repository —
 * neither one ever visits files under the `packages` directory. A rule declared on the consumer
 * side would evaluate nothing. See design.md D4 (corrected during apply, for core-back) — the same
 * reasoning applies to core-front, which had no `eslint.config.mjs` at all before that change.
 *
 * core-back's own `.oxlintrc.json` configures the NATIVE `no-restricted-imports` rule (oxlint
 * 1.83.0 has one, despite `oxlint --rules` printing nothing for every query in this install —
 * that is an empty output, not a negative); this section drives oxlint directly (`--format
 * json`) instead of ESLint's `--format json`.
 *
 * The fixture is written to a real file inside each package's `src/` because oxlint's type-aware
 * rules and ESLint's `recommendedTypeChecked` both need the file to be part of the project, so a
 * virtual/in-memory path would fail for reasons unrelated to the boundary. It is removed in a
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

interface LintMessage {
  ruleId: string | null;
  severity: number;
  message: string;
}

interface LintReport {
  filePath: string;
  messages: LintMessage[];
}

interface OxlintDiagnostic {
  code: string;
  severity: 'error' | 'warning';
  message: string;
}

function parseEslintJson(stdout: string): LintReport {
  const [report] = JSON.parse(stdout) as { filePath?: string; messages?: LintMessage[] }[];

  return { filePath: report?.filePath ?? '', messages: report?.messages ?? [] };
}

/** Builds a lint runner scoped to one package: resolves its own ESLint binary and manages its own
 * throwaway fixture file. Each package resolves ESLint independently under pnpm, and — per the
 * file header — ESLint is invoked as a CHILD PROCESS from the package directory, not through its
 * Node API: the config chain ends in eslint-plugin-prettier, and Prettier resolves ITS plugins
 * relative to `process.cwd()`, which fails when run in-process from the repo root. */
function makePackageLinter(packageRoot: string) {
  const requireFromPackage = createRequire(path.join(packageRoot, 'package.json'));
  const eslintBin = path.join(
    path.dirname(requireFromPackage.resolve('eslint/package.json')),
    'bin',
    'eslint.js',
  );
  const fixturePath = path.join(packageRoot, 'src', '__framework-boundary-fixture__.ts');

  const lintReport = (source: string): LintReport => {
    fs.writeFileSync(fixturePath, source);
    try {
      // eslint exits non-zero when it reports errors, which is the expected path here.
      const stdout = execFileSync(
        process.execPath,
        [eslintBin, '--no-fix', '--format', 'json', fixturePath],
        { cwd: packageRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
      );

      return parseEslintJson(stdout);
    } catch (error) {
      const stdout = (error as { stdout?: string }).stdout ?? '';
      assert.ok(stdout.startsWith('['), `eslint produced no JSON report: ${String(error)}`);

      return parseEslintJson(stdout);
    } finally {
      fs.rmSync(fixturePath, { force: true });
    }
  };

  const lint = (source: string): LintMessage[] => lintReport(source).messages;

  const cleanup = (): void => fs.rmSync(fixturePath, { force: true });

  return { lint, lintReport, cleanup };
}

/** Same idea as `makePackageLinter`, but drives oxlint (`--format json`) instead of ESLint —
 * core-back's boundary check since migrate-backend-to-nestjs-12-esm (task 9.4/9.5). oxlint
 * resolves its own config (`.oxlintrc.json`) from `cwd` automatically. */
function makePackageOxlintLinter(packageRoot: string) {
  const requireFromPackage = createRequire(path.join(packageRoot, 'package.json'));
  const oxlintBin = path.join(
    path.dirname(requireFromPackage.resolve('oxlint/package.json')),
    'bin',
    'oxlint',
  );
  const fixturePath = path.join(packageRoot, 'src', '__framework-boundary-fixture__.ts');

  const lint = (source: string): LintMessage[] => {
    fs.writeFileSync(fixturePath, source);
    try {
      // oxlint exits non-zero when it reports errors, which is the expected path here.
      const stdout = execFileSync(oxlintBin, ['--format', 'json', fixturePath], {
        cwd: packageRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      return parseOxlintJson(stdout);
    } catch (error) {
      const stdout = (error as { stdout?: string }).stdout ?? '';
      assert.ok(stdout.includes('"diagnostics"'), `oxlint produced no JSON report: ${String(error)}`);

      return parseOxlintJson(stdout);
    } finally {
      fs.rmSync(fixturePath, { force: true });
    }
  };

  const cleanup = (): void => fs.rmSync(fixturePath, { force: true });

  return { lint, cleanup };
}

function parseOxlintJson(stdout: string): LintMessage[] {
  const diagnostics = (JSON.parse(stdout).diagnostics ?? []) as OxlintDiagnostic[];
  return diagnostics.map((d) => ({
    ruleId: d.code,
    severity: d.severity === 'error' ? 2 : 1,
    message: d.message,
  }));
}

// ── packages/core-back → backend/src/@app/** ──────────────────────────────────

describe('framework/solution import boundary — core-back', () => {
  const packageRoot = path.join(repoRoot, 'packages', 'core-back');
  const { lint: lintInPackage, cleanup } = makePackageOxlintLinter(packageRoot);
  const BOUNDARY_RULE = 'eslint(no-restricted-imports)';

  after(cleanup);

  it('rejects an import that reaches into the solution tree', () => {
    const messages = lintInPackage(
      `import { permissions } from '../../../backend/src/@app/iam/iam.seed';\n` +
        `export const usedSoTheImportIsNotElided = permissions;\n`,
    );

    const boundaryErrors = messages.filter((m) => m.severity === 2 && m.ruleId === BOUNDARY_RULE);

    assert.ok(
      boundaryErrors.length > 0,
      `expected the package's oxlint config to reject an import of backend/src/@app, ` +
        `got: ${JSON.stringify(messages.map((m) => ({ ruleId: m.ruleId, message: m.message })))}`,
    );
  });

  it('explains what to do instead, so the error is actionable', () => {
    const messages = lintInPackage(
      `import { permissions } from '../../../backend/src/@app/iam/iam.seed';\n` +
        `export const usedSoTheImportIsNotElided = permissions;\n`,
    );

    const boundaryError = messages.find((m) => m.ruleId === BOUNDARY_RULE);

    assert.ok(boundaryError, 'expected a no-solution-imports error');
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

    const boundaryErrors = messages.filter((m) => m.severity === 2 && m.ruleId === BOUNDARY_RULE);

    assert.ok(
      boundaryErrors.length > 0,
      `expected the package's oxlint config to reject the solution alias '@app/*', ` +
        `got: ${JSON.stringify(messages.map((m) => ({ ruleId: m.ruleId, message: m.message })))}`,
    );
  });

  it('leaves imports internal to the package alone', () => {
    const messages = lintInPackage(
      `import { Crypt } from './domain/shared';\n` +
        `export const usedSoTheImportIsNotElided = Crypt;\n`,
    );

    const boundaryErrors = messages.filter((m) => m.ruleId === BOUNDARY_RULE);

    assert.equal(
      boundaryErrors.length,
      0,
      `an intra-package import must not be flagged, got: ${JSON.stringify(
        boundaryErrors.map((m) => m.message),
      )}`,
    );
  });

  it('leaves third-party imports alone', () => {
    const messages = lintInPackage(
      `import { Injectable } from '@nestjs/common';\n` +
        `export const usedSoTheImportIsNotElided = Injectable;\n`,
    );

    const boundaryErrors = messages.filter((m) => m.ruleId === BOUNDARY_RULE);

    assert.equal(boundaryErrors.length, 0, 'a dependency import must not be flagged');
  });
});

// ── packages/core-back manifest — native ESM, no CommonJS entry ──────────────

describe('core-back package manifest — ESM', () => {
  const manifestPath = path.join(repoRoot, 'packages', 'core-back', 'package.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
    type?: string;
    exports?: Record<string, unknown>;
  };

  it('declares "type": "module"', () => {
    assert.equal(manifest.type, 'module', 'package.json must declare "type": "module"');
  });

  it('exposes a single ESM entry point with no require condition', () => {
    const rootExport = manifest.exports?.['.'];
    assert.ok(rootExport && typeof rootExport === 'object', 'exports["."] must be an object');

    const conditions = rootExport as Record<string, unknown>;
    assert.ok('default' in conditions, 'exports["."] must declare a "default" condition');
    assert.ok('types' in conditions, 'exports["."] must declare a "types" condition');
    assert.ok(!('require' in conditions), 'exports["."] must NOT declare a "require" condition');
  });
});

// ── packages/core-front → frontend/src/app/** ─────────────────────────────────

describe('framework/solution import boundary — core-front', () => {
  const packageRoot = path.join(repoRoot, 'packages', 'core-front');
  const { lint: lintInPackage, lintReport, cleanup } = makePackageLinter(packageRoot);

  after(cleanup);

  it('rejects an import that reaches into the solution tree', () => {
    const messages = lintInPackage(
      `import { routes } from '../../../frontend/src/app/app.routes';\n` +
        `export const usedSoTheImportIsNotElided = routes;\n`,
    );

    const boundaryErrors = messages.filter(
      (m) => m.severity === 2 && m.ruleId === 'no-restricted-imports',
    );

    assert.ok(
      boundaryErrors.length > 0,
      `expected core-front's ESLint config to reject an import of frontend/src/app, ` +
        `got: ${JSON.stringify(messages.map((m) => ({ ruleId: m.ruleId, message: m.message })))}`,
    );
  });

  it('explains what to do instead, so the error is actionable', () => {
    const messages = lintInPackage(
      `import { routes } from '../../../frontend/src/app/app.routes';\n` +
        `export const usedSoTheImportIsNotElided = routes;\n`,
    );

    const boundaryError = messages.find((m) => m.ruleId === 'no-restricted-imports');

    assert.ok(boundaryError, 'expected a no-restricted-imports error');
    assert.match(
      boundaryError.message,
      /framework|port|solution/i,
      'the message must name the constraint, not just say "restricted"',
    );
  });

  it('leaves imports internal to the package alone', () => {
    const messages = lintInPackage(
      `import { Operator } from './domain/persistence/query-dsl/operator';\n` +
        `export const usedSoTheImportIsNotElided = Operator;\n`,
    );

    const boundaryErrors = messages.filter((m) => m.ruleId === 'no-restricted-imports');

    assert.equal(
      boundaryErrors.length,
      0,
      `an intra-package import must not be flagged, got: ${JSON.stringify(
        boundaryErrors.map((m) => m.message),
      )}`,
    );
  });

  it('leaves third-party imports alone', () => {
    const messages = lintInPackage(
      `import { Pipe } from '@angular/core';\n` +
        `export const usedSoTheImportIsNotElided = Pipe;\n`,
    );

    const boundaryErrors = messages.filter((m) => m.ruleId === 'no-restricted-imports');

    assert.equal(boundaryErrors.length, 0, 'a dependency import must not be flagged');
  });

  // The package serves the web AND the mobile application, so it may depend on neither's UI
  // library, native shell, nor application configuration (core-front-workspace-package spec).
  const FORBIDDEN_IMPORTS: [string, string][] = [
    ['Spartan', '@spartan-ng/brain/dialog'],
    ['Spartan (scope root)', '@spartan-ng/ui-core'],
    ['Ionic', '@ionic/angular'],
    ['Ionic (standalone subpath)', '@ionic/angular/standalone'],
    ['ionicons', 'ionicons/icons'],
    ['Capacitor', '@capacitor/core'],
    ['Capacitor plugin', '@capacitor/app'],
    ['application environment (baseUrl form)', 'environments/environment'],
    ['application environment type (baseUrl form)', 'environments/environment.type'],
    ['application environment (relative form)', '../../../../frontend/src/environments/environment'],
    ['application environment (sibling form)', '../environment'],
  ];

  for (const [label, specifier] of FORBIDDEN_IMPORTS) {
    it(`rejects ${label} imports and names the file`, () => {
      const { filePath, messages } = lintReport(
        `import { used } from '${specifier}';\n` + `export const usedSoTheImportIsNotElided = used;\n`,
      );

      const boundaryErrors = messages.filter(
        (m) => m.severity === 2 && m.ruleId === 'no-restricted-imports',
      );

      assert.ok(
        boundaryErrors.length > 0,
        `expected core-front's ESLint config to reject '${specifier}', got: ${JSON.stringify(
          messages.map((m) => ({ ruleId: m.ruleId, message: m.message })),
        )}`,
      );
      assert.match(filePath, /__framework-boundary-fixture__\.ts$/, 'the report must name the file');
    });
  }

  for (const access of [
    'window.localStorage',
    'window.sessionStorage',
    'globalThis.localStorage',
    'globalThis.sessionStorage',
  ]) {
    it(`rejects ${access}`, () => {
      const messages = lintInPackage(`export const usedSoTheReadIsNotElided = ${access}.length;\n`);

      assert.ok(
        messages.some((message) => message.ruleId === 'no-restricted-properties'),
        `expected core-front's ESLint config to reject ${access}, got: ${JSON.stringify(messages)}`,
      );
    });
  }

  for (const storage of ['localStorage', 'sessionStorage']) {
    it(`rejects the ${storage} global`, () => {
      const messages = lintInPackage(`export const usedSoTheReadIsNotElided = ${storage}.length;\n`);

      const storageErrors = messages.filter(
        (m) => m.severity === 2 && m.ruleId === 'no-restricted-globals',
      );

      assert.ok(
        storageErrors.length > 0,
        `expected core-front's ESLint config to reject ${storage}, got: ${JSON.stringify(
          messages.map((m) => ({ ruleId: m.ruleId, message: m.message })),
        )}`,
      );
    });
  }

  it('leaves a local variable that merely resembles an environment file alone', () => {
    const messages = lintInPackage(
      `import { Pipe } from '@angular/core';\n` +
        `export const environmentName = 'x';\n` +
        `export const usedSoTheImportIsNotElided = Pipe;\n`,
    );

    assert.equal(messages.filter((m) => m.ruleId === 'no-restricted-imports').length, 0);
  });
});
