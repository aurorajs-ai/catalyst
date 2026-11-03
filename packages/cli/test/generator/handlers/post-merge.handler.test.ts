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
  DEFAULT_POST_MERGE_STEPS,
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
    envPackages: string[];
    manifests: PackageManifest[];
  }): void {
    runPostMergeSteps({
      changes: { added: options.added ?? [], changed: options.changed ?? [] },
      envPackages: options.envPackages,
      log: (message) => lines.push(message),
      manifests: options.manifests,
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
    run({ envPackages: ['alpha'], manifests: [manifest('alpha', {})] });

    expect(calls).to.deep.equal(['install', 'graphql', 'business-rules']);
  });

  it('writes the string keys a newly installed package declares when absent, keeping existing values', () => {
    writeEnv('OAUTH_STRATEGY=custom\n');

    run({
      envPackages: ['identity'],
      manifests: [manifest('identity', { MAILER_HOST: null, OAUTH_STRATEGY: 'local-provider', PORT: '9080' })],
    });

    const env = readEnv();
    expect(env).to.contain('OAUTH_STRATEGY=custom').and.to.not.contain('local-provider');
    expect(env).to.contain('PORT=9080');
    expect(env).to.not.contain('MAILER_HOST');
  });

  it('creates backend/.env when it does not exist', () => {
    run({ envPackages: ['a'], manifests: [manifest('a', { PORT: '9080' })] });

    expect(readEnv()).to.equal('PORT=9080\n');
  });

  it('writes no key of a package that was already installed', () => {
    writeEnv('A=1\n');

    run({ envPackages: [], manifests: [manifest('old', { NEW_KEY: 'x' })] });

    expect(readEnv()).to.equal('A=1\n');
  });

  it('names db:generate for each package whose backend rendering changed, and no other', () => {
    run({
      changed: ['backend/src/@app/alpha/alpha.ts', 'frontend/src/app/beta/b.ts'],
      envPackages: [],
      manifests: [
        manifest('alpha', {}, ['src/@app/alpha']),
        manifest('beta', {}, ['src/@app/beta']),
      ],
    });

    const banner = lines.join('\n');
    expect(banner).to.contain('pnpm db:generate --name alpha');
    expect(banner).to.not.contain('pnpm db:generate --name beta');
  });

  it('lists the required keys still missing or empty, and not the ones the .env now holds', () => {
    writeEnv('REPORTS_DATABASE_USER=\nREPORTS_DATABASE_PASSWORD=secret\n');

    run({
      envPackages: ['reporting'],
      manifests: [manifest('reporting', { REPORTS_DATABASE_PASSWORD: null, REPORTS_DATABASE_USER: null })],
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
      envPackages: ['pp'],
      manifests: [
        manifest('pp', {}, [
          'src/database/migrations/0003_seq.sql',
          'src/database/procedures/pp_set_code',
        ]),
      ],
    });

    const banner = lines.join('\n');
    expect(banner).to.contain('0003_seq').and.to.contain('pp_set_code');
    expect(banner).to.contain('POST /tools/migration/run-scripts');
    expect(banner).to.contain('POST /tools/procedure/run-scripts');
  });

  it('prints nothing when the banner has nothing to name', () => {
    run({ envPackages: ['alpha'], manifests: [manifest('alpha', {}, ['src/@app/alpha'])] });

    expect(lines).to.deep.equal([]);
  });

  describe('a step that fails', () => {
    const IDENTITY = manifest('identity', { MAILER_HOST: null, OAUTH_STRATEGY: 'local-provider' });

    it('stops, names the failed and the remaining steps, prints the pending keys and throws', () => {
      steps.installDependencies = () => {
        throw new Error('ENOTFOUND registry');
      };

      expect(() => run({ envPackages: ['identity'], manifests: [IDENTITY] })).to.throw(
        /"pnpm install" failed: ENOTFOUND registry.*pnpm back:graphql:types.*pnpm br:generate/s,
      );

      expect(calls).to.deep.equal([]);
      const output = lines.join('\n');
      expect(output).to.contain('pnpm back:graphql:types').and.to.contain('pnpm br:generate');
      expect(output).to.contain('OAUTH_STRATEGY=local-provider');
      expect(output).to.match(/required keys[^\n]*\n {2}MAILER_HOST/);
      expect(fs.existsSync(envFile())).to.equal(false);
    });

    it('names the changed packages and the added tools SQL scripts, not a placeholder', () => {
      steps.installDependencies = () => {
        throw new Error('ENOTFOUND registry');
      };

      expect(() =>
        run({
          added: ['backend/src/database/migrations/0003_seq.sql'],
          changed: ['backend/src/@app/alpha/alpha.ts'],
          envPackages: [],
          manifests: [
            manifest('alpha', {}, ['src/@app/alpha', 'src/database/migrations/0003_seq.sql']),
            manifest('beta', {}, ['src/@app/beta']),
          ],
        }),
      ).to.throw(/"pnpm install" failed/);

      const output = lines.join('\n');
      expect(output).to.contain('  pnpm db:generate --name alpha');
      expect(output).to.not.contain('--name beta').and.to.not.contain('<package>');
      expect(output).to.contain('  migration 0003_seq');
      expect(output).to.contain('POST /tools/migration/run-scripts');
    });

    it('lists only what is still pending once the .env keys are written', () => {
      steps.regenerateGraphqlTypes = () => {
        throw new Error('codegen down');
      };

      expect(() => run({ envPackages: ['identity'], manifests: [IDENTITY] })).to.throw(
        /"pnpm back:graphql:types" failed: codegen down.*pnpm br:generate/s,
      );

      expect(readEnv()).to.contain('OAUTH_STRATEGY=local-provider');
      const output = lines.join('\n');
      expect(output).to.not.contain('Add these keys');
      expect(output).to.contain('MAILER_HOST');
      expect(calls).to.deep.equal(['install']);
    });
  });

  describe('DEFAULT_POST_MERGE_STEPS.installDependencies', () => {
    let installDir: string;
    let previousCi: string | undefined;

    beforeEach(() => {
      installDir = fs.mkdtempSync(join(tmpdir(), 'post-merge-install-'));
      previousCi = process.env.CI;
      process.env.CI = 'true';
    });

    afterEach(() => {
      if (previousCi === undefined) delete process.env.CI;
      else process.env.CI = previousCi;
      fs.rmSync(installDir, { force: true, recursive: true });
    });

    // The merge changes package.json on purpose, so the install must update the lockfile; under
    // CI=true pnpm defaults to --frozen-lockfile and refuses. Offline: dropping a dependency needs
    // no registry.
    it('updates a lockfile the merge left out of date, even under CI=true', () => {
      fs.writeFileSync(join(installDir, 'package.json'), '{"name":"p","version":"1.0.0"}\n');
      fs.writeFileSync(
        join(installDir, 'pnpm-lock.yaml'),
        [
          "lockfileVersion: '9.0'",
          '',
          'settings:',
          '  autoInstallPeers: true',
          '  excludeLinksFromLockfile: false',
          '',
          'importers:',
          '',
          '  .:',
          '    dependencies:',
          '      is-odd:',
          '        specifier: ^3.0.0',
          '        version: 3.0.1',
          '',
          'packages:',
          '',
          '  is-odd@3.0.1:',
          '    resolution: {integrity: sha512-CQpnWPrDwmP1+SMHXZhtLtJv90yiyVfluGsX5iNCVkrhQtU3TQHsUWPG9wkdk9Lgd5yNpAg9jQEo90CBaXgWMA==}',
          "    engines: {node: '>=4'}",
          '',
        ].join('\n'),
      );

      expect(() => DEFAULT_POST_MERGE_STEPS.installDependencies(installDir)).not.to.throw();
      expect(fs.readFileSync(join(installDir, 'pnpm-lock.yaml'), 'utf8')).not.to.contain(
        'specifier: ^3.0.0',
      );
    });
  });
});
