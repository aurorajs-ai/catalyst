import { toolsParseMigrationSql } from './tools-parse-migration-sql.function.js';

describe('toolsParseMigrationSql', () => {
  const VALID_SQL = `-- @up
ALTER TABLE "User" ADD COLUMN "phone" varchar(32);

-- @down
ALTER TABLE "User" DROP COLUMN "phone";`;

  it('returns upScript and downScript for a well-formed file', () => {
    const result = toolsParseMigrationSql(VALID_SQL, 'migrations/0001_add_phone_column.sql');

    expect(result.upScript.trim()).toContain('ALTER TABLE');
    expect(result.downScript.trim()).toContain('DROP COLUMN');
  });

  it('trims whitespace from both sections', () => {
    const result = toolsParseMigrationSql(VALID_SQL, 'migrations/0001_add_phone_column.sql');

    expect(result.upScript.trim()).not.toBe('');
    expect(result.downScript.trim()).not.toBe('');
  });

  it('does NOT derive a type field — migrations have no type (unlike procedure)', () => {
    const result = toolsParseMigrationSql(VALID_SQL, 'migrations/0001_add_phone_column.sql');

    expect(result).not.toHaveProperty('type');
    // Only upScript and downScript are returned
    expect(Object.keys(result)).toEqual(expect.arrayContaining(['upScript', 'downScript']));
    expect(Object.keys(result).length).toBe(2);
  });

  it('throws when -- @up delimiter is missing', () => {
    const content = `ALTER TABLE "User" ADD COLUMN "phone" varchar(32);

-- @down
ALTER TABLE "User" DROP COLUMN "phone";`;

    expect(() => toolsParseMigrationSql(content, 'migrations/0001_add_phone_column.sql')).toThrow(
      '0001_add_phone_column.sql',
    );
  });

  it('throws when -- @down delimiter is missing', () => {
    const content = `-- @up
ALTER TABLE "User" ADD COLUMN "phone" varchar(32);`;

    expect(() => toolsParseMigrationSql(content, 'migrations/0001_add_phone_column.sql')).toThrow(
      '0001_add_phone_column.sql',
    );
  });

  it('throws when the up section is empty', () => {
    const content = `-- @up

-- @down
ALTER TABLE "User" DROP COLUMN "phone";`;

    expect(() => toolsParseMigrationSql(content, 'migrations/0001_add_phone_column.sql')).toThrow(
      '0001_add_phone_column.sql',
    );
  });

  it('throws when the down section is empty', () => {
    const content = `-- @up
ALTER TABLE "User" ADD COLUMN "phone" varchar(32);

-- @down
`;

    expect(() => toolsParseMigrationSql(content, 'migrations/0001_add_phone_column.sql')).toThrow(
      '0001_add_phone_column.sql',
    );
  });

  it('error message mentions the file path', () => {
    const content = 'no delimiters here at all';

    expect(() => toolsParseMigrationSql(content, 'migrations/0002_broken.sql')).toThrow(
      /migrations\/0002_broken\.sql/,
    );
  });
});
