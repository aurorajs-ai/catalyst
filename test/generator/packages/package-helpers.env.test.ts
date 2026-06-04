/**
 * TDD tests for the `setEnvValue` helper in package-helpers.ts
 *
 * Tests the idempotent `.env` line rewrite helper:
 * - Existing KEY = value line is rewritten, keeping inline comment.
 * - If line is absent, it is appended.
 * - Re-running is a no-op (byte-identical).
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import * as os from 'node:os';
import { join } from 'node:path';

import { setEnvValue } from '../../../src/generator/packages/package-helpers.js';

function createTmpDir(): string {
  return fs.mkdtempSync(join(os.tmpdir(), 'cli-env-test-'));
}

describe('package-helpers — setEnvValue', () => {
  describe('when the key line already exists', () => {
    it('replaces the value, preserving any inline comment', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(
        envPath,
        'APP_NAME = myapp\nOAUTH_STRATEGY = none # options: none | aurora-hub | local-provider\nDB_HOST = localhost\n',
      );

      setEnvValue(dir, 'OAUTH_STRATEGY', 'local-provider');

      const result = fs.readFileSync(envPath, 'utf8');
      expect(result).to.include(
        'OAUTH_STRATEGY = local-provider # options: none | aurora-hub | local-provider',
      );
      expect(result).to.include('APP_NAME = myapp');
      expect(result).to.include('DB_HOST = localhost');
    });

    it('replaces the value even without an inline comment', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(envPath, 'OAUTH_STRATEGY = none\n');

      setEnvValue(dir, 'OAUTH_STRATEGY', 'local-provider');

      const result = fs.readFileSync(envPath, 'utf8');
      expect(result).to.include('OAUTH_STRATEGY = local-provider');
    });
  });

  describe('when the key line is absent', () => {
    it('appends the key=value line at EOF', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(envPath, 'APP_NAME = myapp\n');

      setEnvValue(dir, 'OAUTH_STRATEGY', 'local-provider');

      const result = fs.readFileSync(envPath, 'utf8');
      expect(result).to.include('OAUTH_STRATEGY = local-provider');
      expect(result).to.include('APP_NAME = myapp');
    });
  });

  describe('idempotency', () => {
    it('running a second time produces byte-identical output', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(
        envPath,
        'OAUTH_STRATEGY = none # options: none | aurora-hub | local-provider\n',
      );

      setEnvValue(dir, 'OAUTH_STRATEGY', 'local-provider');
      const firstRun = fs.readFileSync(envPath, 'utf8');

      setEnvValue(dir, 'OAUTH_STRATEGY', 'local-provider');
      const secondRun = fs.readFileSync(envPath, 'utf8');

      expect(firstRun).to.equal(secondRun);
    });
  });

  describe('$ substitution regression (fix: replacer function)', () => {
    it('writes a value containing $& literally — no dollar substitution', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(envPath, 'TOKEN = old\n');

      setEnvValue(dir, 'TOKEN', 'foo$&bar');

      const result = fs.readFileSync(envPath, 'utf8');
      // Without the replacer-function fix, String.replace() interprets $& as
      // "the matched substring" and would expand it to something like
      // "TOKEN = fooTOKEN = oldbar" instead of the literal value.
      expect(result).to.include('TOKEN = foo$&bar');
    });

    it('writes a value containing $1 literally — no capture-group substitution', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      fs.writeFileSync(envPath, 'SECRET = old\n');

      setEnvValue(dir, 'SECRET', 'prefix$1suffix');

      const result = fs.readFileSync(envPath, 'utf8');
      // Without the fix, $1 would be substituted with the first capture group
      // from the regex, producing garbled output.
      expect(result).to.include('SECRET = prefix$1suffix');
    });
  });

  describe('key with regex metacharacter regression (fix: escaped key)', () => {
    it('matches a key containing a dot literally — not as a wildcard', () => {
      const dir = createTmpDir();
      const envPath = join(dir, '.env');
      // Key contains a literal dot that could be treated as a RegExp wildcard.
      // The regex-metachar fix must escape it so only `FOO.BAR` matches, not e.g. `FOO_BAR`.
      fs.writeFileSync(envPath, 'FOO.BAR = old\nFOO_BAR = unrelated\n');

      setEnvValue(dir, 'FOO.BAR', 'new-value');

      const result = fs.readFileSync(envPath, 'utf8');
      expect(result).to.include('FOO.BAR = new-value');
      // The unrelated line must not have been touched.
      expect(result).to.include('FOO_BAR = unrelated');
    });
  });
});
