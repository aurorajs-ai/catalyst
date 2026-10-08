import { SapIntegrationSapSyncErrorStageEnum } from '@api/graphql.js';
import {
  SapPullStageError,
  buildDeltaFilter,
  deltaOrderBy,
  parseSapDate,
  parseSapTime,
  readPassPosition,
  sapPullPendingEvent,
  subtractOverlap,
  type SapPullFields,
} from './sap-pull-delta.js';

const FIELDS: SapPullFields = {
  keyField: 'Key',
  creationDateField: 'CreatedOn',
  creationTimeField: 'CreatedAt',
  changeDateField: 'ChangedOn',
  changeTimeField: 'ChangedAt',
};

describe('parseSapDate()', () => {
  it('(a) reads /Date(ms)/ as a UTC calendar date', () => {
    expect(parseSapDate('/Date(1791417600000)/')).toBe('2026-10-08');
  });

  it('(b) is not shifted by the process time zone', () => {
    const original = process.env.TZ;
    process.env.TZ = 'America/Los_Angeles';
    try {
      expect(parseSapDate('/Date(1791417600000)/')).toBe('2026-10-08');
    } finally {
      process.env.TZ = original;
    }
  });

  it('(c) reads a date before 1970 and a leap day', () => {
    expect(parseSapDate('/Date(-86400000)/')).toBe('1969-12-31');
    expect(parseSapDate('/Date(1709164800000)/')).toBe('2024-02-29');
  });

  it('(d) returns null for null or undefined', () => {
    expect(parseSapDate(null)).toBeNull();
    expect(parseSapDate(undefined)).toBeNull();
  });

  it('(e) rejects a value that is not an OData date', () => {
    expect(() => parseSapDate('2026-10-08')).toThrow(SapPullStageError);
  });
});

describe('parseSapTime()', () => {
  it('(f) reads PTxxHxxMxxS as HH:MM:SS with zero padding', () => {
    expect(parseSapTime('PT15H41M04S')).toBe('15:41:04');
    expect(parseSapTime('PT0H5M9S')).toBe('00:05:09');
  });

  it('(g) accepts omitted zero components', () => {
    expect(parseSapTime('PT15H')).toBe('15:00:00');
    expect(parseSapTime('PT0S')).toBe('00:00:00');
  });

  it('(h) returns null for null or undefined and rejects other shapes', () => {
    expect(parseSapTime(null)).toBeNull();
    expect(parseSapTime(undefined)).toBeNull();
    expect(() => parseSapTime('15:41:04')).toThrow(SapPullStageError);
  });
});

describe('readPassPosition()', () => {
  const changed = {
    Key: 'BP-1',
    ChangedOn: '/Date(1791417600000)/',
    ChangedAt: 'PT10H30M00S',
    CreatedOn: '/Date(1709164800000)/',
    CreatedAt: 'PT01H00M00S',
  };

  it('(i) pass A reads the change date, change time and key', () => {
    expect(readPassPosition(changed, FIELDS, 'A')).toEqual({
      date: '2026-10-08',
      time: '10:30:00',
      key: 'BP-1',
    });
  });

  it('(j) pass B reads the creation date, creation time and key', () => {
    const never = { ...changed, ChangedOn: null, ChangedAt: null };
    expect(readPassPosition(never, FIELDS, 'B')).toEqual({
      date: '2024-02-29',
      time: '01:00:00',
      key: 'BP-1',
    });
  });

  it('(k) rejects a set pass date with a null time, naming the time field and the key as PROJECT', () => {
    const broken = { ...changed, ChangedAt: null };
    const act = () => readPassPosition(broken, FIELDS, 'A');

    expect(act).toThrow(SapPullStageError);
    expect(act).toThrow(/ChangedAt/);
    expect(act).toThrow(/BP-1/);
    try {
      act();
    } catch (error) {
      expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
    }
  });

  it('(l) rejects a record whose pass date is null', () => {
    expect(() => readPassPosition({ ...changed, ChangedOn: null }, FIELDS, 'A')).toThrow(
      /ChangedOn/,
    );
  });

  it('(m) rejects a record without a key', () => {
    expect(() => readPassPosition({ ...changed, Key: undefined }, FIELDS, 'A')).toThrow(/Key/);
  });

  it('(m2) rejects a key that is not a string, so the keyset never pages after "[object Object]"', () => {
    expect(() => readPassPosition({ ...changed, Key: { id: 'BP-1' } }, FIELDS, 'A')).toThrow(
      SapPullStageError,
    );
  });

  it('(m3) rejects a numeric key: the keyset filter quotes the key, so only Edm.String keys work', () => {
    const act = () => readPassPosition({ ...changed, Key: 17 }, FIELDS, 'A');

    expect(act).toThrow(SapPullStageError);
    expect(act).toThrow(/only Edm\.String keys/);
    expect(act).toThrow(/"Key"/);
    try {
      act();
    } catch (error) {
      expect((error as SapPullStageError).stage).toBe(SapIntegrationSapSyncErrorStageEnum.PROJECT);
    }
  });
});

describe('subtractOverlap()', () => {
  it('(n) subtracts the overlap across midnight', () => {
    expect(subtractOverlap('2026-10-08', '00:05:00', 600)).toEqual({
      date: '2026-10-07',
      time: '23:55:00',
    });
  });

  it('(o) stays on the same day when the overlap does not cross midnight', () => {
    expect(subtractOverlap('2026-10-08', '10:30:00', 600)).toEqual({
      date: '2026-10-08',
      time: '10:20:00',
    });
  });

  it('(p) crosses a month and a year boundary', () => {
    expect(subtractOverlap('2026-03-01', '00:00:30', 60)).toEqual({
      date: '2026-02-28',
      time: '23:59:30',
    });
    expect(subtractOverlap('2027-01-01', '00:00:00', 1)).toEqual({
      date: '2026-12-31',
      time: '23:59:59',
    });
  });

  it('(q) crosses a leap day', () => {
    expect(subtractOverlap('2024-03-01', '00:00:00', 3600)).toEqual({
      date: '2024-02-29',
      time: '23:00:00',
    });
  });

  it('(r) is independent of the process time zone and its DST changes', () => {
    const original = process.env.TZ;
    process.env.TZ = 'Europe/Madrid';
    try {
      // 2026-10-25 02:30 happens twice in Madrid; naive UTC arithmetic must ignore that.
      expect(subtractOverlap('2026-10-25', '03:00:00', 1800)).toEqual({
        date: '2026-10-25',
        time: '02:30:00',
      });
    } finally {
      process.env.TZ = original;
    }
  });
});

describe('buildDeltaFilter()', () => {
  const cutoff = { date: '2026-10-07', time: '23:55:00' };
  const after = { date: '2026-10-08', time: '10:30:05', key: "O'Neil" };
  const D = "datetime'2026-10-07T00:00:00'";
  const T = "time'PT23H55M00S'";
  const d = "datetime'2026-10-08T00:00:00'";
  const t = "time'PT10H30M05S'";

  it('(s) pass A, first page with a watermark', () => {
    expect(buildDeltaFilter(FIELDS, 'A', cutoff, null)).toBe(
      `ChangedOn ne null and (ChangedOn gt ${D} or (ChangedOn eq ${D} and ChangedAt gt ${T}))`,
    );
  });

  it('(t) pass A, next page continues strictly after date, time and key', () => {
    expect(buildDeltaFilter(FIELDS, 'A', cutoff, after)).toBe(
      `ChangedOn ne null and (ChangedOn gt ${d} or (ChangedOn eq ${d} and ` +
        `(ChangedAt gt ${t} or (ChangedAt eq ${t} and Key gt 'O''Neil'))))`,
    );
  });

  it('(u) pass B, first page with a watermark', () => {
    expect(buildDeltaFilter(FIELDS, 'B', cutoff, null)).toBe(
      `ChangedOn eq null and (CreatedOn gt ${D} or (CreatedOn eq ${D} and CreatedAt gt ${T}))`,
    );
  });

  it('(v) pass B, next page', () => {
    expect(buildDeltaFilter(FIELDS, 'B', cutoff, after)).toBe(
      `ChangedOn eq null and (CreatedOn gt ${d} or (CreatedOn eq ${d} and ` +
        `(CreatedAt gt ${t} or (CreatedAt eq ${t} and Key gt 'O''Neil'))))`,
    );
  });

  it('(w) without a watermark the first page of each pass has only the null test', () => {
    expect(buildDeltaFilter(FIELDS, 'A', null, null)).toBe('ChangedOn ne null');
    expect(buildDeltaFilter(FIELDS, 'B', null, null)).toBe('ChangedOn eq null');
  });

  it('(x) the next page ignores the cutoff, so the overlap applies to the first page only', () => {
    const withCutoff = buildDeltaFilter(FIELDS, 'A', cutoff, after);
    const withoutCutoff = buildDeltaFilter(FIELDS, 'A', null, after);
    expect(withCutoff).toBe(withoutCutoff);
    expect(withCutoff).not.toContain(D);
  });

  it('(y) escapes every quote of the key by doubling it', () => {
    const filter = buildDeltaFilter(FIELDS, 'A', null, { ...after, key: "a'b''c" });
    expect(filter).toContain("Key gt 'a''b''''c'");
  });
});

describe('deltaOrderBy()', () => {
  it('(z) pass A orders by change date, change time and key', () => {
    expect(deltaOrderBy(FIELDS, 'A')).toEqual(['ChangedOn', 'ChangedAt', 'Key']);
  });

  it('(aa) pass B orders by creation date, creation time and key', () => {
    expect(deltaOrderBy(FIELDS, 'B')).toEqual(['CreatedOn', 'CreatedAt', 'Key']);
  });
});

describe('sapPullPendingEvent()', () => {
  it('(ag) names the doorbell after the business object code', () => {
    expect(sapPullPendingEvent('BusinessPartner')).toBe(
      'sapIntegration.sapPullRecord.pending.BusinessPartner',
    );
  });
});
