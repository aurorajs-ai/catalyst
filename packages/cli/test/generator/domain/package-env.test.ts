import { expect } from 'chai';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.ts';

import {
  addedToolsSqlScripts,
  envValuesToWrite,
  missingRequiredEnvKeys,
} from '../../../src/generator/domain/package-env.ts';

const manifest = (name: string, env: PackageManifest['env']): PackageManifest =>
  ({ env, name }) as PackageManifest;

const withPaths = (name: string, paths: string[]): PackageManifest =>
  ({ backend: { paths }, name }) as PackageManifest;

describe('package env', () => {
  describe('envValuesToWrite', () => {
    it('writes keys that have a value and are absent, never a null key or an existing one', () => {
      const manifests = [
        manifest('identity', { MAILER_HOST: null, OAUTH_STRATEGY: 'local-provider', PORT: '1' }),
      ];

      expect(envValuesToWrite(manifests, 'PORT = 9080 # kept\n')).to.deep.equal({
        OAUTH_STRATEGY: 'local-provider',
      });
    });
  });

  describe('missingRequiredEnvKeys', () => {
    it('lists the required keys absent or empty in the .env, once, in manifest order', () => {
      const manifests = [
        manifest('a', { A: null, B: null, C: 'x' }),
        manifest('b', { A: null, D: null }),
      ];

      expect(missingRequiredEnvKeys(manifests, 'A=1\nD=\n# B=1\n')).to.deep.equal(['B', 'D']);
    });

    it('does not list a key another manifest gives a value, nor one the .env already holds', () => {
      const manifests = [manifest('a', { K: null, L: null }), manifest('b', { K: 'v' })];

      expect(missingRequiredEnvKeys(manifests, 'L = 5\n')).to.deep.equal([]);
    });
  });

  describe('addedToolsSqlScripts', () => {
    const bpp = withPaths('bpp', [
      'src/@app/bpp',
      'src/database/migrations/0005_create_sequence.sql',
      'src/database/procedures/bpp_set_number',
      'src/database/procedures/bpp_trg_set_number',
    ]);

    it('names the migration files and procedure directories the merge added, from the copy paths', () => {
      const added = [
        'backend/src/@app/bpp/bpp.ts',
        'backend/src/database/migrations/0005_create_sequence.sql',
        'backend/src/database/procedures/bpp_set_number/definition.sql',
        'backend/src/database/procedures/bpp_trg_set_number/definition.sql',
        'backend/src/database/procedures/bpp_trg_set_number/trigger.sql',
      ];

      expect(addedToolsSqlScripts([bpp], added)).to.deep.equal({
        migrations: ['0005_create_sequence'],
        procedures: ['bpp_set_number', 'bpp_trg_set_number'],
      });
    });

    it('ignores declared scripts the merge did not add and files outside the copy paths', () => {
      const added = [
        'backend/src/database/migrations/0099_developer_own.sql',
        'backend/src/database/procedures/developer_own/definition.sql',
        'backend/src/@app/bpp/bpp.ts',
      ];

      expect(addedToolsSqlScripts([bpp], added)).to.deep.equal({ migrations: [], procedures: [] });
    });

    it('returns nothing for a package that declares no SQL', () => {
      const plain = withPaths('plain', ['src/@app/plain']);

      expect(addedToolsSqlScripts([plain], ['backend/src/@app/plain/a.ts'])).to.deep.equal({
        migrations: [],
        procedures: [],
      });
    });

    it('lists each script once and sorted across manifests', () => {
      const a = withPaths('a', ['src/database/procedures/zeta', 'src/database/procedures/alpha']);
      const b = withPaths('b', ['src/database/procedures/alpha']);
      const added = [
        'backend/src/database/procedures/zeta/x.sql',
        'backend/src/database/procedures/alpha/x.sql',
      ];

      expect(addedToolsSqlScripts([a, b], added).procedures).to.deep.equal(['alpha', 'zeta']);
    });
  });
});
