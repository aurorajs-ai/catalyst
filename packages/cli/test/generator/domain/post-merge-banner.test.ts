import { expect } from 'chai';

import {
  formatPostMergeBanner,
  formatSkippedPostMergeSteps,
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

  describe('formatSkippedPostMergeSteps', () => {
    it('names the steps to run after the conflicts are resolved', () => {
      const text = formatSkippedPostMergeSteps();

      expect(text).to.contain('pnpm install');
      expect(text).to.contain('pnpm back:graphql:types');
      expect(text).to.contain('pnpm br:generate');
      expect(text).to.contain('pnpm db:generate --name <package>');
    });
  });
});
