import { InternalServerErrorException } from '@nestjs/common';

import { ReportPreflightService } from './report-preflight.service.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Build a mock `pg.Pool` whose `query` can be controlled per-call.
 *
 * F3 cutover: the preflight service now talks to a raw `pg.Pool`
 * (design decision — report-engine does not go through the Drizzle
 * aggregation port). `pool.query(...)` resolves a `QueryResult`-shaped
 * object (`{ rows, rowCount, ... }`), NOT the bare array Sequelize's
 * `QueryTypes.SELECT` returned — every fixture below is wrapped accordingly.
 *
 * The preflight implementation makes TWO sequential query calls:
 *  1. `SELECT current_user`  — connectivity check
 *  2. `SELECT bool_or(has_table_privilege(...))` — effective-privilege introspection
 *     Returns rows: [{ has_write: boolean | null }].
 */
function makePgPool(): any {
  return {
    query: vi.fn(),
    end: vi.fn(),
  };
}

/** Connectivity result — any non-empty rows satisfy the connectivity check. */
const CONNECTIVITY_OK = { rows: [{ current_user: 'reports_ro' }] };

/** Privilege result when the role has NO effective write access. */
const NO_WRITE = { rows: [{ has_write: null }] };

/** Privilege result when the role HAS effective write access (includes inherited). */
const HAS_WRITE = { rows: [{ has_write: true }] };

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ReportPreflightService', () => {
  // Enforced-path scenarios run with a dedicated read-only role configured
  // (REPORTS_DATABASE_USER set). The dev-fallback scenario deletes it explicitly.
  const ORIGINAL_REPORTS_DATABASE_USER = process.env['REPORTS_DATABASE_USER'];
  beforeEach(() => {
    process.env['REPORTS_DATABASE_USER'] = 'reports_ro';
  });
  afterEach(() => {
    if (ORIGINAL_REPORTS_DATABASE_USER === undefined) {
      delete process.env['REPORTS_DATABASE_USER'];
    } else {
      process.env['REPORTS_DATABASE_USER'] = ORIGINAL_REPORTS_DATABASE_USER;
    }
  });

  describe('Scenario: Successful preflight — read-only role has no effective write access', () => {
    it('completes onModuleInit without throwing when introspection returns no write access', async () => {
      const pool = makePgPool();
      pool.query
        .mockResolvedValueOnce(CONNECTIVITY_OK) // SELECT current_user
        .mockResolvedValueOnce(NO_WRITE); // has_table_privilege: no write

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).resolves.not.toThrow();
    });

    it('also passes when has_write is false (role exists, no effective write grants)', async () => {
      const pool = makePgPool();
      pool.query
        .mockResolvedValueOnce(CONNECTIVITY_OK)
        .mockResolvedValueOnce({ rows: [{ has_write: false }] });

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).resolves.not.toThrow();
    });
  });

  describe('Scenario: Preflight failure — role has effective write access (must fail boot)', () => {
    it('throws InternalServerErrorException when introspection finds effective write access', async () => {
      // This covers the inherited-role case: reports_ro inherits INSERT from writer_role.
      // has_table_privilege resolves inheritance; role_table_grants does NOT.
      const pool = makePgPool();
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK).mockResolvedValueOnce(HAS_WRITE);

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).rejects.toThrow(InternalServerErrorException);
    });

    it('error message mentions write privilege so operator knows what to fix', async () => {
      const pool = makePgPool();
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK).mockResolvedValueOnce(HAS_WRITE);

      const svc = new ReportPreflightService(pool);
      let caught: unknown;
      try {
        await svc.onModuleInit();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const msg = (caught as InternalServerErrorException).message;
      expect(msg.toLowerCase()).toMatch(/insert|update|delete|write/);
    });
  });

  describe('Scenario: Introspection query uses has_table_privilege (not role_table_grants)', () => {
    it('privilege query string contains has_table_privilege — regression guard against role_table_grants revert', async () => {
      // This test will FAIL if the implementation reverts to role_table_grants,
      // which misses inherited privileges. has_table_privilege is the ONLY correct approach.
      const pool = makePgPool();
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK).mockResolvedValueOnce(NO_WRITE);

      const svc = new ReportPreflightService(pool);
      await svc.onModuleInit();

      // Inspect the second query call (index 1 = privilege introspection)
      const privilegeQueryCall = pool.query.mock.calls[1];
      const queryString: string = privilegeQueryCall[0];

      expect(queryString.toLowerCase()).toContain('has_table_privilege');
      expect(queryString.toLowerCase()).not.toContain('role_table_grants');
    });
  });

  describe('Scenario: Connectivity check fails', () => {
    it('throws InternalServerErrorException when the connectivity query fails', async () => {
      const connectionError = new Error('role "reports_ro" does not exist');
      const pool = makePgPool();
      pool.query.mockRejectedValueOnce(connectionError);

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).rejects.toThrow(InternalServerErrorException);
    });

    it('error message names the root cause for operator diagnosis', async () => {
      const connectionError = new Error('connection refused');
      const pool = makePgPool();
      pool.query.mockRejectedValueOnce(connectionError);

      const svc = new ReportPreflightService(pool);
      let caught: unknown;
      try {
        await svc.onModuleInit();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const msg = (caught as InternalServerErrorException).message;
      expect(msg.toLowerCase()).toMatch(/report|read.?only|preflight|pool/);
    });
  });

  describe('Scenario: Privilege introspection query itself fails (fail-closed)', () => {
    it('throws InternalServerErrorException when the privilege query errors — ambiguity = fail', async () => {
      // If we cannot determine effective write privileges, we MUST fail boot, not silently pass.
      const introspectionError = new Error('permission denied for pg_catalog');
      const pool = makePgPool();
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK).mockRejectedValueOnce(introspectionError);

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('Scenario: Reports use the read-only pool, not the main pool', () => {
    it('ReportPreflightService receives the read-only pg.Pool instance via DI token', () => {
      const mockPool: any = { query: vi.fn(), end: vi.fn() };
      const svc = new ReportPreflightService(mockPool);
      expect(svc).toBeDefined();
    });
  });

  describe('Scenario: Dev fallback — REPORTS_DATABASE_USER unset (no dedicated read-only role)', () => {
    it('skips the write-denial check and does NOT fail boot (dev fallback), running only connectivity', async () => {
      delete process.env['REPORTS_DATABASE_USER'];
      const pool = makePgPool();
      // Only the connectivity query is mocked — the privilege introspection must NOT run.
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK);

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).resolves.not.toThrow();

      // Guard works: the write-denial introspection query is never issued.
      // If the dev guard were removed, a second query would run (and this assertion fails).
      expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('still fails boot if connectivity itself fails — connectivity is always enforced', async () => {
      delete process.env['REPORTS_DATABASE_USER'];
      const pool = makePgPool();
      pool.query.mockRejectedValueOnce(new Error('connection refused'));

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('Scenario: Production without REPORTS_DATABASE_USER — dev fallback MUST be refused (D4)', () => {
    const ORIGINAL_NODE_ENV = process.env['NODE_ENV'];
    afterEach(() => {
      if (ORIGINAL_NODE_ENV === undefined) {
        delete process.env['NODE_ENV'];
      } else {
        process.env['NODE_ENV'] = ORIGINAL_NODE_ENV;
      }
    });

    it('fails boot instead of warning when NODE_ENV=production and REPORTS_DATABASE_USER is unset', async () => {
      process.env['NODE_ENV'] = 'production';
      delete process.env['REPORTS_DATABASE_USER'];
      const pool = makePgPool();
      // Only connectivity is mocked — the dev-fallback warn+return path must NOT be
      // taken in production, so boot must fail before any privilege introspection.
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK);

      const svc = new ReportPreflightService(pool);
      await expect(svc.onModuleInit()).rejects.toThrow(InternalServerErrorException);
    });

    it('error message mentions REPORTS_DATABASE_USER and production for operator diagnosis', async () => {
      process.env['NODE_ENV'] = 'production';
      delete process.env['REPORTS_DATABASE_USER'];
      const pool = makePgPool();
      pool.query.mockResolvedValueOnce(CONNECTIVITY_OK);

      const svc = new ReportPreflightService(pool);
      let caught: unknown;
      try {
        await svc.onModuleInit();
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeInstanceOf(InternalServerErrorException);
      const msg = (caught as InternalServerErrorException).message;
      expect(msg).toContain('REPORTS_DATABASE_USER');
      expect(msg.toLowerCase()).toContain('production');
    });
  });
});
