import { expect } from 'chai';

import type { PackageManifest } from '../../../src/generator/domain/package-manifest.js';

import {
  envValuesToWrite,
  missingRequiredEnvKeys,
} from '../../../src/generator/domain/package-env.js';

const manifest = (name: string, env: PackageManifest['env']): PackageManifest =>
  ({ env, name }) as PackageManifest;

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
});
