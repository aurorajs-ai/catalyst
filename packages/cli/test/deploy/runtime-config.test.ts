import { expect } from 'chai';

import {
  buildRuntimeConfig,
  cliOwnedKeys,
  parseRuntimeConfig,
} from '../../src/deploy/domain/runtime-config.js';

const FILE = 'backend/.env.prod.enc';

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

describe('runtime configuration', () => {
  describe('cliOwnedKeys', () => {
    it('always owns the two OAuth content keys', () => {
      expect(cliOwnedKeys({ database: false, redis: false })).to.deep.equal([
        'OAUTH_PRIVATE_KEY',
        'OAUTH_PUBLIC_KEY',
      ]);
    });

    it('owns the DATABASE_* keys only with a declared database', () => {
      const keys = cliOwnedKeys({ database: true, redis: false });

      expect(keys).to.include.members([
        'DATABASE_HOST',
        'DATABASE_PORT',
        'DATABASE_USER',
        'DATABASE_PASSWORD',
        'DATABASE_SCHEMA',
      ]);
      expect(keys.some((key) => key.startsWith('REDIS_'))).to.equal(false);
    });

    it('owns the REDIS_* keys only with redis: true', () => {
      const keys = cliOwnedKeys({ database: false, redis: true });

      expect(keys).to.include.members([
        'REDIS_HOST',
        'REDIS_PORT',
        'REDIS_PASSWORD',
      ]);
      expect(keys.some((key) => key.startsWith('DATABASE_'))).to.equal(false);
    });
  });

  describe('parseRuntimeConfig', () => {
    it('parses the decrypted dotenv content', () => {
      const parsed = parseRuntimeConfig({
        content: 'APP_CORS_ORIGIN=https://app.example.com\nNODE_ENV=production\n',
        file: FILE,
        owned: cliOwnedKeys({ database: true, redis: true }),
      });

      expect(parsed).to.deep.equal({
        APP_CORS_ORIGIN: 'https://app.example.com',
        NODE_ENV: 'production',
      });
    });

    it('rejects an OAuth content key, naming the key and the file', () => {
      const message = errorOf(() =>
        parseRuntimeConfig({
          content: 'OAUTH_PRIVATE_KEY=abc\n',
          file: FILE,
          owned: cliOwnedKeys({ database: false, redis: false }),
        }),
      );

      expect(message).to.include('OAUTH_PRIVATE_KEY');
      expect(message).to.include(FILE);
    });

    it('rejects DATABASE_HOST when the database is declared', () => {
      const message = errorOf(() =>
        parseRuntimeConfig({
          content: 'DATABASE_HOST=localhost\n',
          file: FILE,
          owned: cliOwnedKeys({ database: true, redis: false }),
        }),
      );

      expect(message).to.include('DATABASE_HOST');
      expect(message).to.include(FILE);
    });

    it('rejects REDIS_PASSWORD when redis is declared', () => {
      const message = errorOf(() =>
        parseRuntimeConfig({
          content: 'REDIS_PASSWORD=x\n',
          file: FILE,
          owned: cliOwnedKeys({ database: false, redis: true }),
        }),
      );

      expect(message).to.include('REDIS_PASSWORD');
    });

    it('lists every colliding key in one error', () => {
      const message = errorOf(() =>
        parseRuntimeConfig({
          content: 'DATABASE_HOST=h\nREDIS_HOST=r\nOAUTH_PUBLIC_KEY=k\nOK=1\n',
          file: FILE,
          owned: cliOwnedKeys({ database: true, redis: true }),
        }),
      );

      for (const key of ['DATABASE_HOST', 'REDIS_HOST', 'OAUTH_PUBLIC_KEY']) {
        expect(message, key).to.include(key);
      }

      expect(message).to.not.include('OK');
    });

    it('allows an external database when no database is declared', () => {
      const parsed = parseRuntimeConfig({
        content: 'DATABASE_HOST=db.internal\nDATABASE_PASSWORD=s3cret\n',
        file: FILE,
        owned: cliOwnedKeys({ database: false, redis: false }),
      });

      expect(parsed.DATABASE_HOST).to.equal('db.internal');
    });

    it('allows REDIS_* keys when redis is not declared', () => {
      const parsed = parseRuntimeConfig({
        content: 'REDIS_HOST=cache.internal\n',
        file: FILE,
        owned: cliOwnedKeys({ database: false, redis: false }),
      });

      expect(parsed.REDIS_HOST).to.equal('cache.internal');
    });

    it('does not leak a secret value into the collision error', () => {
      const message = errorOf(() =>
        parseRuntimeConfig({
          content: 'DATABASE_PASSWORD=very-secret-value\n',
          file: FILE,
          owned: cliOwnedKeys({ database: true, redis: false }),
        }),
      );

      expect(message).to.not.include('very-secret-value');
    });
  });

  describe('buildRuntimeConfig', () => {
    it('is the union of the decrypted and the CLI-owned variables', () => {
      expect(
        buildRuntimeConfig({
          decrypted: { NODE_ENV: 'production' },
          derived: { DATABASE_HOST: 'abc', OAUTH_PRIVATE_KEY: 'pem' },
        }),
      ).to.deep.equal({
        DATABASE_HOST: 'abc',
        NODE_ENV: 'production',
        OAUTH_PRIVATE_KEY: 'pem',
      });
    });
  });
});
