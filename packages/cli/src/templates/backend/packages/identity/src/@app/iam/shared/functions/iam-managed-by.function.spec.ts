import type { HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException } from '@nestjs/common';
import {
  iamAssertManagedRecordWritable,
  iamCallerManagedBy,
  iamForeignManagedWhere,
  iamStripWindowingKeys,
} from './iam-managed-by.function.js';

const MANAGED_BY = 'business-partner-portal';
const OTHER_MANAGED_BY = 'some-other-module';

const buildMeta = (managedBy?: unknown): HandlerMeta =>
  ({ timezone: 'UTC', repositoryOptions: { auditing: null }, meta: { managedBy } }) as HandlerMeta;

describe('iamCallerManagedBy', () => {
  it('returns the string value declared in handlerMeta.meta.managedBy', () => {
    expect(iamCallerManagedBy(buildMeta(MANAGED_BY))).toBe(MANAGED_BY);
  });

  it('returns undefined when handlerMeta is absent', () => {
    expect(iamCallerManagedBy(undefined)).toBeUndefined();
  });

  it('returns undefined when handlerMeta.meta is absent', () => {
    expect(iamCallerManagedBy({ timezone: 'UTC' } as HandlerMeta)).toBeUndefined();
  });

  it('returns undefined when meta.managedBy is a non-string value (never trusted as an identity)', () => {
    expect(iamCallerManagedBy(buildMeta(42))).toBeUndefined();
    expect(iamCallerManagedBy(buildMeta(null))).toBeUndefined();
    expect(iamCallerManagedBy(buildMeta({ nested: true }))).toBeUndefined();
  });
});

describe('iamAssertManagedRecordWritable', () => {
  it('passes (no throw) when the record has managedBy = null', () => {
    expect(() =>
      iamAssertManagedRecordWritable({ managedBy: null }, buildMeta(undefined)),
    ).not.toThrow();
  });

  it('passes (no throw) when the caller declares the SAME identity as the record', () => {
    expect(() =>
      iamAssertManagedRecordWritable({ managedBy: MANAGED_BY }, buildMeta(MANAGED_BY)),
    ).not.toThrow();
  });

  it('throws a 409 ConflictException (iam.error.managedRecordLocked) when the caller declares a DIFFERENT identity', () => {
    expect(() =>
      iamAssertManagedRecordWritable({ managedBy: MANAGED_BY }, buildMeta(OTHER_MANAGED_BY)),
    ).toThrow(ConflictException);

    try {
      iamAssertManagedRecordWritable({ managedBy: MANAGED_BY }, buildMeta(OTHER_MANAGED_BY));
      throw new Error('expected iamAssertManagedRecordWritable to throw');
    } catch (error) {
      expect(error).toMatchObject({
        response: {
          statusCode: 409,
          translation: 'iam.error.managedRecordLocked',
          placeholders: { managedBy: MANAGED_BY },
        },
      });
    }
  });

  it('throws when the record is managed and the caller declares NO identity at all', () => {
    expect(() =>
      iamAssertManagedRecordWritable({ managedBy: MANAGED_BY }, buildMeta(undefined)),
    ).toThrow(ConflictException);
  });

  it('throws when handlerMeta itself is undefined and the record is managed', () => {
    expect(() => iamAssertManagedRecordWritable({ managedBy: MANAGED_BY }, undefined)).toThrow(
      ConflictException,
    );
  });
});

describe('iamForeignManagedWhere', () => {
  it('matches every managed record when the caller declares no identity', () => {
    expect(iamForeignManagedWhere(buildMeta(undefined))).toEqual({
      managedBy: { isNull: false },
    });
  });

  it('matches managed records NOT owned by the caller when the caller declares an identity', () => {
    expect(iamForeignManagedWhere(buildMeta(MANAGED_BY))).toEqual({
      and: [{ managedBy: { isNull: false } }, { managedBy: { ne: MANAGED_BY } }],
    });
  });
});

describe('iamStripWindowingKeys', () => {
  it('drops limit, offset, order and aggregation but keeps where', () => {
    const stripped = iamStripWindowingKeys({
      where: { isActive: { eq: true } },
      limit: 10,
      offset: 20,
      order: [{ field: 'name', dir: 'asc' }],
      aggregation: { fields: [{ fn: 'count', field: 'id' }] },
    });

    expect(stripped).toEqual({ where: { isActive: { eq: true } } });
  });

  it('returns undefined unchanged when the statement itself is undefined', () => {
    expect(iamStripWindowingKeys(undefined)).toBeUndefined();
  });
});
