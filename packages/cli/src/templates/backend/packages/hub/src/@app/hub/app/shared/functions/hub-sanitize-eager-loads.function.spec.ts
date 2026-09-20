import { hubSanitizeEagerLoads } from './hub-sanitize-eager-loads.function.js';

describe('hubSanitizeEagerLoads', () => {
  it('strips `include` (legacy Sequelize shape)', () => {
    const result = hubSanitizeEagerLoads({
      where: { isActive: { eq: true } },
      include: [{ association: 'application' }],
    });

    expect(result).not.toHaveProperty('include');
    expect(result).toMatchObject({ where: { isActive: { eq: true } } });
  });

  it('strips `relations` (Aurora Query DSL eager-load block)', () => {
    const result = hubSanitizeEagerLoads({
      where: { isActive: { eq: true } },
      relations: { application: true },
    } as any);

    expect(result).not.toHaveProperty('relations');
    expect(result).toMatchObject({ where: { isActive: { eq: true } } });
  });

  it('strips BOTH `include` and `relations` simultaneously', () => {
    const result = hubSanitizeEagerLoads({
      include: [{ association: 'x' }],
      relations: { application: true },
      where: { isActive: { eq: true } },
    } as any);

    expect(result).not.toHaveProperty('include');
    expect(result).not.toHaveProperty('relations');
  });

  it('preserves `where` / `limit` / `offset` untouched', () => {
    const result = hubSanitizeEagerLoads({
      where: { name: { iLike: '%portal%' } },
      limit: 10,
      offset: 20,
      include: [{ association: 'other' }],
    });

    expect(result).toMatchObject({
      where: { name: { iLike: '%portal%' } },
      limit: 10,
      offset: 20,
    });
    expect(result).not.toHaveProperty('include');
  });

  it('passes `undefined` through unmodified', () => {
    expect(hubSanitizeEagerLoads(undefined)).toBeUndefined();
  });

  it('returns statements unchanged when they carry no eager-load key', () => {
    const statement = { where: { isActive: { eq: true } }, limit: 5 } as any;

    const result = hubSanitizeEagerLoads(statement);

    expect(result).toEqual(statement);
  });

  it('does not mutate the original statement object', () => {
    const statement = {
      where: { isActive: { eq: true } },
      include: [{ association: 'application' }],
    } as any;

    hubSanitizeEagerLoads(statement);

    expect(statement).toHaveProperty('include');
  });
});
