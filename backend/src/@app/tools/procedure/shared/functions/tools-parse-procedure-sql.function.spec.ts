import { toolsParseProcedureSql } from './tools-parse-procedure-sql.function.js';

describe('toolsParseProcedureSql', () => {
  const VALID_SQL = `-- @up
CREATE OR REPLACE FUNCTION calculate_order_total(p_order_id UUID)
RETURNS numeric AS $$
BEGIN
  RETURN 42;
END;
$$ LANGUAGE plpgsql;

-- @down
DROP FUNCTION IF EXISTS calculate_order_total(UUID);`;

  it('returns upScript and downScript for a well-formed file', () => {
    const result = toolsParseProcedureSql(VALID_SQL, 'procedures/calculate_order_total/1.sql');

    expect(result.upScript.trim()).toContain('CREATE OR REPLACE FUNCTION');
    expect(result.downScript.trim()).toContain('DROP FUNCTION');
  });

  it('trims whitespace from both sections', () => {
    const result = toolsParseProcedureSql(VALID_SQL, 'procedures/calculate_order_total/1.sql');

    expect(result.upScript.trim()).not.toBe('');
    expect(result.downScript.trim()).not.toBe('');
  });

  it('throws when -- @up delimiter is missing', () => {
    const content = `CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE plpgsql;

-- @down
DROP FUNCTION IF EXISTS foo();`;

    expect(() => toolsParseProcedureSql(content, 'procedures/foo/1.sql')).toThrow(
      'procedures/foo/1.sql',
    );
  });

  it('throws when -- @down delimiter is missing', () => {
    const content = `-- @up
CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE plpgsql;`;

    expect(() => toolsParseProcedureSql(content, 'procedures/foo/1.sql')).toThrow(
      'procedures/foo/1.sql',
    );
  });

  it('throws when the up section is empty', () => {
    const content = `-- @up

-- @down
DROP FUNCTION IF EXISTS foo();`;

    expect(() => toolsParseProcedureSql(content, 'procedures/foo/1.sql')).toThrow(
      'procedures/foo/1.sql',
    );
  });

  it('throws when the down section is empty', () => {
    const content = `-- @up
CREATE OR REPLACE FUNCTION foo() RETURNS void AS $$ $$ LANGUAGE plpgsql;

-- @down
`;

    expect(() => toolsParseProcedureSql(content, 'procedures/foo/1.sql')).toThrow(
      'procedures/foo/1.sql',
    );
  });

  it('error message mentions the file path', () => {
    const content = 'no delimiters here at all';

    expect(() => toolsParseProcedureSql(content, 'procedures/bar/2.sql')).toThrow(
      /procedures\/bar\/2\.sql/,
    );
  });
});
