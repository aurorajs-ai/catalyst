import { InternalServerErrorException } from '@nestjs/common';
import { Pool } from 'pg';

import { reportDbPoolProvider } from './report-db-pool.provider.js';

const EXPECTED_POOL_CLASS = Pool;

/**
 * Unit tests for `reportDbPoolProvider`'s credential-resolution factory.
 *
 * Design D4 (fail-closed): the read-only pool MUST NOT silently fall back to
 * the main write-capable credentials in production. Missing REPORTS_DATABASE_USER
 * in production is a BOOT FAILURE, not a warning.
 *
 * F3 cutover: the factory builds its OWN `pg.Pool` (design decision — the
 * report-engine does NOT go through the Drizzle aggregation port), replacing
 * the incumbent's own Sequelize pool. Same env vars, same fail-closed guard.
 */
describe('reportDbPoolProvider', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  const buildPool = (): unknown => {
    const factory = (reportDbPoolProvider as { useFactory: () => unknown }).useFactory;
    return factory();
  };

  describe('Scenario: Production without a dedicated read-only role', () => {
    it('throws instead of falling back to the main write-capable credentials', () => {
      process.env['NODE_ENV'] = 'production';
      delete process.env['REPORTS_DATABASE_USER'];

      expect(() => buildPool()).toThrow(InternalServerErrorException);
    });

    it('error message names REPORTS_DATABASE_USER so the operator knows what to provision', () => {
      process.env['NODE_ENV'] = 'production';
      delete process.env['REPORTS_DATABASE_USER'];

      let caught: unknown;
      try {
        buildPool();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const msg = (caught as InternalServerErrorException).message;
      expect(msg).toContain('REPORTS_DATABASE_USER');
    });
  });

  describe('Scenario: Non-production dev fallback remains usable', () => {
    it('does not throw and builds a pool using main credentials when REPORTS_DATABASE_USER is unset', () => {
      process.env['NODE_ENV'] = 'test';
      delete process.env['REPORTS_DATABASE_USER'];

      expect(() => buildPool()).not.toThrow();
    });

    it('falls back to the DATABASE_* names the main connection reads when REPORTS_DATABASE_* are unset', () => {
      process.env['NODE_ENV'] = 'test';
      for (const key of [
        'REPORTS_DATABASE_USER',
        'REPORTS_DATABASE_PASSWORD',
        'REPORTS_DATABASE_HOST',
        'REPORTS_DATABASE_SCHEMA',
        'REPORTS_DATABASE_PORT',
      ]) {
        delete process.env[key];
      }
      process.env['DATABASE_USER'] = 'main_user';
      process.env['DATABASE_PASSWORD'] = 'main_pass';
      process.env['DATABASE_HOST'] = 'main-host';
      process.env['DATABASE_SCHEMA'] = 'main_db';
      process.env['DATABASE_PORT'] = '6543';

      const pool = buildPool() as {
        options: { user: string; password: string; host: string; database: string; port: number };
      };

      expect(pool.options).toMatchObject({
        user: 'main_user',
        password: 'main_pass',
        host: 'main-host',
        database: 'main_db',
        port: 6543,
      });
    });

    it('REPORTS_DATABASE_* take precedence over DATABASE_*', () => {
      process.env['NODE_ENV'] = 'test';
      process.env['REPORTS_DATABASE_USER'] = 'reports_ro';
      process.env['REPORTS_DATABASE_PASSWORD'] = 'ro_pass';
      process.env['REPORTS_DATABASE_HOST'] = 'ro-host';
      process.env['REPORTS_DATABASE_SCHEMA'] = 'ro_db';
      process.env['REPORTS_DATABASE_PORT'] = '7777';
      process.env['DATABASE_USER'] = 'main_user';
      process.env['DATABASE_HOST'] = 'main-host';

      const pool = buildPool() as {
        options: { user: string; host: string; database: string; port: number };
      };

      expect(pool.options).toMatchObject({
        user: 'reports_ro',
        host: 'ro-host',
        database: 'ro_db',
        port: 7777,
      });
    });
  });

  describe('Scenario: Production WITH a dedicated read-only role configured', () => {
    it('does not throw when REPORTS_DATABASE_USER is set', () => {
      process.env['NODE_ENV'] = 'production';
      process.env['REPORTS_DATABASE_USER'] = 'reports_ro';
      process.env['REPORTS_DATABASE_PASSWORD'] = 'secret';

      expect(() => buildPool()).not.toThrow();
    });
  });

  describe('Scenario: F3 cutover — the factory builds a pg.Pool, not a Sequelize instance', () => {
    it('returns an instance of pg.Pool', () => {
      process.env['NODE_ENV'] = 'test';
      delete process.env['REPORTS_DATABASE_USER'];

      const pool = buildPool();

      expect(pool).toBeInstanceOf(EXPECTED_POOL_CLASS);
    });

    it('the built pool exposes the pg.Pool query surface (query/connect/end)', () => {
      process.env['NODE_ENV'] = 'test';
      delete process.env['REPORTS_DATABASE_USER'];

      const pool = buildPool() as { query: unknown; connect: unknown; end: unknown };

      expect(typeof pool.query).toBe('function');
      expect(typeof pool.connect).toBe('function');
      expect(typeof pool.end).toBe('function');
    });
  });
});
