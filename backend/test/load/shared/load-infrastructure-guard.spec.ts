import { assertLoadInfrastructure } from './load-infrastructure-guard.js';

const safe = { REDIS_PORT: '6390', DATABASE_SCHEMA: 'aurora_dev_load' };

describe('assertLoadInfrastructure', () => {
  it('accepts an isolated Redis port and a database whose name ends in _load', () => {
    expect(() => assertLoadInfrastructure(safe)).not.toThrow();
  });

  it('refuses the shared Redis port 6379', () => {
    expect(() => assertLoadInfrastructure({ ...safe, REDIS_PORT: '6379' })).toThrow(/REDIS_PORT/);
  });

  it('refuses an unset or empty REDIS_PORT: the default is the shared Redis', () => {
    expect(() => assertLoadInfrastructure({ DATABASE_SCHEMA: safe.DATABASE_SCHEMA })).toThrow(
      /REDIS_PORT/,
    );
    expect(() => assertLoadInfrastructure({ ...safe, REDIS_PORT: '' })).toThrow(/REDIS_PORT/);
  });

  it('refuses 6379 written with spaces or leading zeros', () => {
    expect(() => assertLoadInfrastructure({ ...safe, REDIS_PORT: ' 6379 ' })).toThrow(/REDIS_PORT/);
    expect(() => assertLoadInfrastructure({ ...safe, REDIS_PORT: '06379' })).toThrow(/REDIS_PORT/);
  });

  it('refuses a database name that does not end in _load', () => {
    expect(() => assertLoadInfrastructure({ ...safe, DATABASE_SCHEMA: 'aurora_dev' })).toThrow(
      /DATABASE_SCHEMA/,
    );
    expect(() => assertLoadInfrastructure({ ...safe, DATABASE_SCHEMA: 'aurora_load_old' })).toThrow(
      /DATABASE_SCHEMA/,
    );
  });

  it('refuses an unset DATABASE_SCHEMA', () => {
    expect(() => assertLoadInfrastructure({ REDIS_PORT: safe.REDIS_PORT })).toThrow(
      /DATABASE_SCHEMA/,
    );
  });

  it('reports both problems in one message', () => {
    expect(() => assertLoadInfrastructure({})).toThrow(/REDIS_PORT[\s\S]*DATABASE_SCHEMA/);
  });
});
