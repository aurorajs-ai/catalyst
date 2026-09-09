import type { Pool, PoolClient } from 'pg';

import { formatAsJson, formatAsTable, runReadOnlyQuery, validateReadOnlyQuery } from './query';

describe('validateReadOnlyQuery', () => {
  it('rejects empty input', () => {
    expect(validateReadOnlyQuery('')).toEqual({ ok: false, reason: expect.any(String) });
  });

  it('rejects blank input', () => {
    expect(validateReadOnlyQuery('   \n  ')).toEqual({ ok: false, reason: expect.any(String) });
  });

  it('accepts a SELECT statement', () => {
    expect(validateReadOnlyQuery('SELECT 1')).toEqual({ ok: true, query: 'SELECT 1' });
  });

  it('accepts a WITH statement', () => {
    const query = 'WITH t AS (SELECT 1) SELECT * FROM t';
    expect(validateReadOnlyQuery(query)).toEqual({ ok: true, query });
  });

  it('is case-insensitive on the leading keyword', () => {
    expect(validateReadOnlyQuery('select 1')).toEqual({ ok: true, query: 'select 1' });
    expect(validateReadOnlyQuery('With x AS (SELECT 1) SELECT * FROM x')).toEqual({
      ok: true,
      query: 'With x AS (SELECT 1) SELECT * FROM x',
    });
  });

  it('rejects a keyword that only looks like SELECT/WITH by prefix (word boundary)', () => {
    const result = validateReadOnlyQuery('SELECTFROM foo');
    expect(result.ok).toBe(false);
  });

  it('rejects INSERT/UPDATE/DELETE/DROP statements', () => {
    expect(validateReadOnlyQuery('INSERT INTO foo VALUES (1)').ok).toBe(false);
    expect(validateReadOnlyQuery('UPDATE foo SET x = 1').ok).toBe(false);
    expect(validateReadOnlyQuery('DELETE FROM foo').ok).toBe(false);
    expect(validateReadOnlyQuery('DROP TABLE foo').ok).toBe(false);
  });

  it('rejects a statement disguised behind leading whitespace and a semicolon', () => {
    const result = validateReadOnlyQuery('   ; DROP TABLE foo');
    expect(result.ok).toBe(false);
  });

  it('strips a single trailing semicolon (and trailing whitespace after it)', () => {
    expect(validateReadOnlyQuery('SELECT 1;')).toEqual({ ok: true, query: 'SELECT 1' });
    expect(validateReadOnlyQuery('SELECT 1;   ')).toEqual({ ok: true, query: 'SELECT 1' });
  });

  it('rejects more than one statement (semicolon-separated)', () => {
    const result = validateReadOnlyQuery('SELECT 1; DROP TABLE foo');
    expect(result.ok).toBe(false);
  });

  it('rejects a query with an embedded semicolon even with a trailing one too', () => {
    const result = validateReadOnlyQuery('SELECT 1; SELECT 2;');
    expect(result.ok).toBe(false);
  });
});

describe('formatAsTable', () => {
  it('renders an empty result set', () => {
    expect(formatAsTable([])).toBe('(0 rows)');
  });

  it('renders a header row and aligned columns', () => {
    const rows = [
      { id: 'uuid-1', name: 'feature' },
      { id: 'uuid-2', name: 'a' },
    ];
    const table = formatAsTable(rows);
    const lines = table.split('\n');

    expect(lines[0]).toContain('id');
    expect(lines[0]).toContain('name');
    expect(table).toContain('uuid-1');
    expect(table).toContain('uuid-2');
    expect(table).toContain('feature');
  });

  it('renders null/undefined cell values as empty strings, not the literal text', () => {
    const rows = [{ id: 'uuid-1', deletedAt: null }];
    const table = formatAsTable(rows);
    expect(table).not.toContain('null');
  });
});

describe('formatAsJson', () => {
  it('pretty-prints rows as JSON with 2-space indent', () => {
    const rows = [{ id: 'uuid-1' }];
    expect(formatAsJson(rows)).toBe(JSON.stringify(rows, null, 2));
  });

  it('renders an empty array', () => {
    expect(formatAsJson([])).toBe('[]');
  });
});

describe('runReadOnlyQuery', () => {
  function createMockPool(client: Partial<PoolClient>): Pool {
    return {
      connect: jest.fn().mockResolvedValue(client),
    } as unknown as Pool;
  }

  it('runs BEGIN TRANSACTION READ ONLY, the query, then COMMIT, and releases the client', async () => {
    const calls: unknown[] = [];
    const client: Partial<PoolClient> = {
      query: jest.fn((sql: string) => {
        calls.push(sql);
        return Promise.resolve({ rows: [{ id: 'uuid-1' }] });
      }) as unknown as PoolClient['query'],
      release: jest.fn(),
    };
    const pool = createMockPool(client);

    const rows = await runReadOnlyQuery(pool, 'SELECT 1');

    expect(calls).toEqual(['BEGIN TRANSACTION READ ONLY', 'SELECT 1', 'COMMIT']);
    expect(client.release).toHaveBeenCalledTimes(1);
    expect(rows).toEqual([{ id: 'uuid-1' }]);
  });

  it('rolls back and re-throws when the query fails, and still releases the client', async () => {
    const calls: unknown[] = [];
    const failure = new Error('boom');
    const client: Partial<PoolClient> = {
      query: jest.fn((sql: string) => {
        calls.push(sql);
        if (sql === 'SELECT 1') {
          return Promise.reject(failure);
        }
        return Promise.resolve({ rows: [] });
      }) as unknown as PoolClient['query'],
      release: jest.fn(),
    };
    const pool = createMockPool(client);

    await expect(runReadOnlyQuery(pool, 'SELECT 1')).rejects.toThrow(failure);

    expect(calls).toEqual(['BEGIN TRANSACTION READ ONLY', 'SELECT 1', 'ROLLBACK']);
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});
