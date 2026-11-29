import { readWorkingStateCopy, writeWorkingStateCopy } from './working-state-storage';

const KEY_PREFIX = 'au-data-table-working-state:';

describe('working-state storage', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('stores the copy under a key built from the tableId', () => {
    writeWorkingStateCopy('iam.tag.list', { search: 'acme' });

    expect(JSON.parse(localStorage.getItem(`${KEY_PREFIX}iam.tag.list`) ?? 'null')).toEqual({
      search: 'acme',
    });
  });

  it('reads back what was written', () => {
    const params = { search: 'acme', sort: '-name', page: '2', size: '20', filter: 'abc' };
    writeWorkingStateCopy('iam.tag.list', params);

    expect(readWorkingStateCopy('iam.tag.list')).toEqual(params);
  });

  it('keeps two tableIds apart', () => {
    writeWorkingStateCopy('iam.tag.list', { search: 'a' });
    writeWorkingStateCopy('iam.role.list', { search: 'b' });

    expect(readWorkingStateCopy('iam.tag.list')).toEqual({ search: 'a' });
    expect(readWorkingStateCopy('iam.role.list')).toEqual({ search: 'b' });
  });

  it('returns no copy when nothing was stored', () => {
    expect(readWorkingStateCopy('iam.tag.list')).toBeNull();
  });

  it('overwrites the previous copy, so a cleared state leaves an empty copy', () => {
    writeWorkingStateCopy('iam.tag.list', { search: 'a' });
    writeWorkingStateCopy('iam.tag.list', {});

    expect(readWorkingStateCopy('iam.tag.list')).toEqual({});
  });

  it('degrades to no copy when getItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(readWorkingStateCopy('iam.tag.list')).toBeNull();
  });

  it('does not throw when setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });

    expect(() => writeWorkingStateCopy('iam.tag.list', { search: 'a' })).not.toThrow();
  });

  it.each([
    ['corrupt JSON', '{not json'],
    ['a string', '"text"'],
    ['null', 'null'],
    ['an array', '[1,2]'],
    ['a number', '42'],
  ])('degrades to no copy for %s', (_label, stored) => {
    localStorage.setItem(`${KEY_PREFIX}iam.tag.list`, stored);

    expect(readWorkingStateCopy('iam.tag.list')).toBeNull();
  });

  it('ignores unknown keys and non-string values inside the stored object', () => {
    localStorage.setItem(
      `${KEY_PREFIX}iam.tag.list`,
      JSON.stringify({ search: 'a', page: 3, extra: 'x', view: 'v', filter: 'f' }),
    );

    expect(readWorkingStateCopy('iam.tag.list')).toEqual({ search: 'a', filter: 'f' });
  });
});
