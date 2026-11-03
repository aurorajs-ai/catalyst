import { expect } from 'chai';

import {
  formatPendingPostMergeSteps,
  formatPostMergeBanner,
} from '../../../src/generator/domain/post-merge-banner.js';

const NONE = { migrations: [], procedures: [] };

describe('post-merge banner', () => {
  describe('formatPostMergeBanner', () => {
    it('names db:generate once per changed package', () => {
      const banner = formatPostMergeBanner({
        changedPackages: ['identity', 'production-planning'],
        missingEnvKeys: [],
        scripts: NONE,
      });

      expect(banner).to.contain('pnpm db:generate --name identity');
      expect(banner).to.contain('pnpm db:generate --name production-planning');
      expect(banner).to.not.contain('run-scripts');
      expect(banner).to.not.contain('backend/.env');
    });

    it('lists the required keys still missing', () => {
      const banner = formatPostMergeBanner({
        changedPackages: ['reporting'],
        missingEnvKeys: ['REPORTS_DATABASE_USER', 'REPORTS_DATABASE_PASSWORD'],
        scripts: NONE,
      });

      expect(banner).to.contain('REPORTS_DATABASE_USER').and.to.contain('REPORTS_DATABASE_PASSWORD');
    });

    it('names every added script and both endpoints in one generic step', () => {
      const banner = formatPostMergeBanner({
        changedPackages: [],
        missingEnvKeys: [],
        scripts: { migrations: ['0005_seq'], procedures: ['proc_a', 'proc_b'] },
      });

      expect(banner).to.contain('0005_seq').and.to.contain('proc_a').and.to.contain('proc_b');
      expect(banner).to.contain('POST /tools/migration/run-scripts');
      expect(banner).to.contain('POST /tools/procedure/run-scripts');
      expect(banner.match(/run-scripts/g)).to.have.length(2);
    });

    it('is empty when there is nothing to name', () => {
      expect(
        formatPostMergeBanner({ changedPackages: [], missingEnvKeys: [], scripts: NONE }),
      ).to.equal('');
    });
  });

  describe('formatPendingPostMergeSteps', () => {
    const STEPS = ['pnpm install', 'pnpm back:graphql:types', 'pnpm br:generate'];

    it('names the lead-in, the pending steps and the per-package db:generate', () => {
      const text = formatPendingPostMergeSteps({
        changedPackages: ['alpha', 'beta'],
        leadIn: 'The post-merge steps did not run.',
        requiredEnvKeys: [],
        scripts: { migrations: ['0003_seq.sql'], procedures: ['refresh'] },
        steps: STEPS,
        valuedEnvKeys: {},
      });

      expect(text).to.contain('The post-merge steps did not run.');
      expect(text).to.contain('  pnpm install');
      expect(text).to.contain('  pnpm back:graphql:types');
      expect(text).to.contain('  pnpm br:generate');
      expect(text).to.contain('  pnpm db:generate --name alpha');
      expect(text).to.contain('  pnpm db:generate --name beta');
      expect(text).to.not.contain('<package>');
      expect(text).to.contain('  migration 0003_seq.sql').and.to.contain('  procedure refresh');
      expect(text).to.contain('POST /tools/migration/run-scripts');
    });

    it('names each valued key with its value to write and each required key to set', () => {
      const text = formatPendingPostMergeSteps({
        changedPackages: [],
        leadIn: 'x',
        requiredEnvKeys: ['MAILER_HOST'],
        scripts: { migrations: [], procedures: [] },
        steps: STEPS,
        valuedEnvKeys: { OAUTH_STRATEGY: 'local-provider' },
      });

      expect(text).to.contain('  OAUTH_STRATEGY=local-provider');
      expect(text).to.match(/required keys[^\n]*\n {2}MAILER_HOST$/m);
    });

    it('prints no env section when no key is pending', () => {
      const text = formatPendingPostMergeSteps({
        changedPackages: [],
        leadIn: 'x',
        requiredEnvKeys: [],
        scripts: { migrations: [], procedures: [] },
        steps: STEPS,
        valuedEnvKeys: {},
      });

      expect(text).to.not.contain('backend/.env');
      expect(text).to.not.contain('db:generate');
      expect(text).to.not.contain('Tools SQL scripts');
    });
  });
});
