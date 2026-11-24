/**
 * Judgment Day round 2, finding 3: a REQUIRED-APPEND hard stop fires at step
 * 6/7 of `generateBackModule` — AFTER steps 1-5 have written every `@app` and
 * `@api` file, and BEFORE `saveLockFiles` (step 11).
 *
 * Skipping the lock on that path left the lock carrying the PREVIOUS hashes
 * while the files on disk were already new, so the next `--force` regen read
 * every one of them as user-modified and emitted a flood of bogus `.origin`
 * proposals whose "current" side was the aborted run's own output. And the
 * closing summary (`commands/generate/index.ts`) never runs on a throw, so
 * nothing told the operator what had landed.
 *
 * The abort is forced through the real mechanism, not a stub: `@app/iam/index.ts`
 * carries the `// ignored file` sentinel with no registration for the module,
 * which is exactly the REQUIRED-APPEND condition
 * `generateBackAppBoundedContextReferences` refuses to skip.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { format } from 'node:util';

import type {
  GenerationContext,
  ModuleDefinitionSchema,
} from '../../../src/generator/domain/model.js';

import { generateBackModule } from '../../../src/generator/handlers/back.handler.js';

const LOCK_PATH = path.join('blueprint', 'iam', '.locks', 'back', 'probe.lock.json');

function makeSchema(): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamProbe',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    excludedFiles: [],
    excludedOperations: [],
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'probe',
    moduleNames: 'probes',
  };
}

function makeCtx(): GenerationContext {
  return {
    baseDir: '',
    flags: {},
    lockFiles: [],
    overwrittenFiles: [],
    packageOwnedBoundedContexts: new Map(),
    schema: makeSchema(),
    scope: 'back',
  };
}

/** Runs `fn` with `console.log` captured — the sink `handler-utils.ts::logger` is. */
async function captureLogs(fn: () => Promise<void>): Promise<string[]> {
  const logs: string[] = [];
  const originalLog = console.log;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (console as any).log = (...args: unknown[]) => {
    // `node:util.format` resolves the %s/%d placeholders exactly as
    // `console.log` does, so the assertions read the line the operator sees.
    logs.push(format(...(args as [unknown, ...unknown[]])));
  };

  try {
    await fn();
  } finally {
    console.log = originalLog;
  }

  return logs;
}

describe('generateBackModule — an aborted run leaves a consistent lock (finding 3)', () => {
  let tempDir: string;
  let originalCwd: string;

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(path.join(tmpdir(), 'aurora-back-aborted-run-'));
    process.chdir(tempDir);

    // `CodeWriter`'s ts-morph Project resolves `<srcDirectory>/../tsconfig.json`.
    fs.writeFileSync(
      path.join(tempDir, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          module: 'ESNext',
          moduleResolution: 'NodeNext',
          target: 'ES2022',
        },
      }),
      'utf8',
    );

    // The BC barrel, adopted with the sentinel and WITHOUT this module's
    // registration: a REQUIRED-APPEND target with a genuinely missing entry.
    const bcDir = path.join(tempDir, 'src', '@app', 'iam');
    fs.mkdirSync(bcDir, { recursive: true });
    fs.writeFileSync(
      path.join(bcDir, 'index.ts'),
      `// ignored file
export const IamHandlers = [];
export const IamServices = [];
export const IamRepositories = [];
`,
      'utf8',
    );
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('persists the lock for everything steps 1-5 already wrote, and names it', async () => {
    let thrown: Error | undefined;

    const logs = await captureLogs(async () => {
      try {
        await generateBackModule(makeCtx());
      } catch (error) {
        thrown = error as Error;
      }
    });

    // The abort is the REQUIRED-APPEND hard stop, at step 6.
    expect(thrown, 'the run must abort').to.exist;
    expect(thrown!.message).to.contain('REQUIRED-APPEND');
    expect(thrown!.message).to.contain(path.join('@app', 'iam', 'index.ts'));

    // Steps 1-5 landed real files on disk...
    const fieldSchema = path.join(
      'src',
      '@app',
      'iam',
      'probe',
      'domain',
      'iam-probe.field-schema.ts',
    );
    expect(fs.existsSync(fieldSchema), 'steps 1-5 must have written files').to.equal(
      true,
    );

    // ...so the lock MUST cover them, or the next --force regen reads every
    // one of them as user-modified.
    expect(fs.existsSync(LOCK_PATH), 'the lock must be written on the abort path').to.equal(
      true,
    );
    const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8')) as {
      files: { integrity: string; path: string }[];
    };
    const lockedPaths = new Set(lock.files.map((entry) => entry.path));
    expect(lockedPaths.has(fieldSchema), `lock must contain ${fieldSchema}`).to.equal(
      true,
    );

    // And the operator is told what landed — the closing summary never runs.
    const partialLine = logs.find((line) => line.includes('PARTIAL EMISSION'));
    expect(partialLine, 'expected a [PARTIAL EMISSION] report').to.exist;
    expect(partialLine).to.contain('iam');
    expect(partialLine).to.contain('probe');
    expect(partialLine).to.match(/\d+ file\(s\) rendered/);
  });
});
