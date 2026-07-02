import { InternalServerErrorException } from '@nestjs/common';

import { reportDbPoolProvider } from './report-db-pool.provider';

/**
 * Unit tests for `reportDbPoolProvider`'s credential-resolution factory.
 *
 * Design D4 (fail-closed): the read-only pool MUST NOT silently fall back to
 * the main write-capable credentials in production. Missing REPORTS_DB_USER
 * in production is a BOOT FAILURE, not a warning.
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
      delete process.env['REPORTS_DB_USER'];

      expect(() => buildPool()).toThrow(InternalServerErrorException);
    });

    it('error message names REPORTS_DB_USER so the operator knows what to provision', () => {
      process.env['NODE_ENV'] = 'production';
      delete process.env['REPORTS_DB_USER'];

      let caught: unknown;
      try {
        buildPool();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const msg = (caught as InternalServerErrorException).message;
      expect(msg).toContain('REPORTS_DB_USER');
    });
  });

  describe('Scenario: Non-production dev fallback remains usable', () => {
    it('does not throw and builds a pool using main credentials when REPORTS_DB_USER is unset', () => {
      process.env['NODE_ENV'] = 'test';
      delete process.env['REPORTS_DB_USER'];

      expect(() => buildPool()).not.toThrow();
    });
  });

  describe('Scenario: Production WITH a dedicated read-only role configured', () => {
    it('does not throw when REPORTS_DB_USER is set', () => {
      process.env['NODE_ENV'] = 'production';
      process.env['REPORTS_DB_USER'] = 'reports_ro';
      process.env['REPORTS_DB_PASSWORD'] = 'secret';

      expect(() => buildPool()).not.toThrow();
    });
  });
});
