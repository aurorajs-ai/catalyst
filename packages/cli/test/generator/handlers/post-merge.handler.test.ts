/**
 * `runPostMergeSteps` — what `catalyst add` and `catalyst upgrade` do after a clean merge. The
 * side-effecting steps are injected; the `.env` is a real file in a temp directory.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.js';

import {
  type PostMergeSteps,
  runPostMergeSteps,
} from '../../../src/generator/handlers/post-merge.handler.js';

const manifest = (name: string, env: PackageManifest['env'], paths: string[] = []): PackageManifest =>
  ({ backend: { paths }, env, name }) as PackageManifest;

describe('runPostMergeSteps', () => {
  let projectDir: string;
  let calls: string[];
  let lines: string[];
  let steps: PostMergeSteps;

  const envFile = (): string => join(projectDir, 'backend', '.env');
  const writeEnv = (content: string): void => {
    fs.mkdirSync(join(projectDir, 'backend'), { recursive: true });
    fs.writeFileSync(envFile(), content);
  };

  const readEnv = (): string => fs.readFileSync(envFile(), 'utf8');

  function run(options: {
    added?: string[];
    changed?: string[];
    manifests: PackageManifest[];
    newlyInstalled: string[];
  }): void {
    runPostMergeSteps({
      changes: { added: options.added ?? [], changed: options.changed ?? [] },
      log: (message) => lines.push(message),
      manifests: options.manifests,
      newlyInstalled: options.newlyInstalled,
      projectDir,
      steps,
    });
  }

  beforeEach(() => {
    projectDir = fs.mkdtempSync(join(tmpdir(), 'aurora-post-merge-'));
    calls = [];
    lines = [];
    steps = {
      installDependencies: () => calls.push('install'),
      regenerateBusinessRulesIndex: () => calls.push('business-rules'),
      regenerateGraphqlTypes: () => calls.push('graphql'),
    };
  });

  afterEach(() => {
    fs.rmSync(projectDir, { force: true, recursive: true });
  });

  it('installs the dependencies, regenerates the GraphQL types and the rules index, in that order', () => {
    run({ manifests: [manifest('alpha', {})], newlyInstalled: ['alpha'] });

    expect(calls).to.deep.equal(['install', 'graphql', 'business-rules']);
  });

  it('writes the string keys a newly installed package declares when absent, keeping existing values', () => {
    writeEnv('OAUTH_STRATEGY=custom\n');

    run({
      manifests: [manifest('identity', { MAILER_HOST: null, OAUTH_STRATEGY: 'local-provider', PORT: '9080' })],
      newlyInstalled: ['identity'],
    });

    const env = readEnv();
    expect(env).to.contain('OAUTH_STRATEGY=custom').and.to.not.contain('local-provider');
    expect(env).to.contain('PORT=9080');
    expect(env).to.not.contain('MAILER_HOST');
  });

  it('creates backend/.env when it does not exist', () => {
    run({ manifests: [manifest('a', { PORT: '9080' })], newlyInstalled: ['a'] });

    expect(readEnv()).to.equal('PORT=9080\n');
  });

  it('writes no key of a package that was already installed', () => {
    writeEnv('A=1\n');

    run({ manifests: [manifest('old', { NEW_KEY: 'x' })], newlyInstalled: [] });

    expect(readEnv()).to.equal('A=1\n');
  });

  it('names db:generate for each package whose backend rendering changed, and no other', () => {
    run({
      changed: ['backend/src/@app/alpha/alpha.ts', 'frontend/src/app/beta/b.ts'],
      manifests: [
        manifest('alpha', {}, ['src/@app/alpha']),
        manifest('beta', {}, ['src/@app/beta']),
      ],
      newlyInstalled: [],
    });

    const banner = lines.join('\n');
    expect(banner).to.contain('pnpm db:generate --name alpha');
    expect(banner).to.not.contain('pnpm db:generate --name beta');
  });

  it('lists the required keys still missing or empty, and not the ones the .env now holds', () => {
    writeEnv('REPORTS_DATABASE_USER=\nREPORTS_DATABASE_PASSWORD=secret\n');

    run({
      manifests: [manifest('reporting', { REPORTS_DATABASE_PASSWORD: null, REPORTS_DATABASE_USER: null })],
      newlyInstalled: ['reporting'],
    });

    const banner = lines.join('\n');
    expect(banner).to.contain('REPORTS_DATABASE_USER');
    expect(banner).to.not.contain('REPORTS_DATABASE_PASSWORD');
  });

  it('names the tools SQL scripts the merge added with both run-scripts endpoints', () => {
    run({
      added: [
        'backend/src/database/migrations/0003_seq.sql',
        'backend/src/database/procedures/pp_set_code/definition.sql',
      ],
      manifests: [
        manifest('pp', {}, [
          'src/database/migrations/0003_seq.sql',
          'src/database/procedures/pp_set_code',
        ]),
      ],
      newlyInstalled: ['pp'],
    });

    const banner = lines.join('\n');
    expect(banner).to.contain('0003_seq').and.to.contain('pp_set_code');
    expect(banner).to.contain('POST /tools/migration/run-scripts');
    expect(banner).to.contain('POST /tools/procedure/run-scripts');
  });

  it('prints nothing when the banner has nothing to name', () => {
    run({ manifests: [manifest('alpha', {}, ['src/@app/alpha'])], newlyInstalled: ['alpha'] });

    expect(lines).to.deep.equal([]);
  });
});
