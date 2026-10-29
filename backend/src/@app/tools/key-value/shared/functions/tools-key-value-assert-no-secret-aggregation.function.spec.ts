import { BadRequestException } from '@nestjs/common';
import { toolsKeyValueAssertNoSecretAggregation } from './tools-key-value-assert-no-secret-aggregation.function.js';

const rejected = [
  ['aggregates the value field', { aggregation: { fields: [{ fn: 'max', field: 'value' }] } }],
  [
    'groups by value',
    { aggregation: { fields: [{ fn: 'count', field: 'id' }], groupBy: ['value'] } },
  ],
  [
    'aliases an aggregate as value',
    { aggregation: { fields: [{ fn: 'max', field: 'key', as: 'value' }] } },
  ],
  [
    'aliases an aggregate as type',
    { aggregation: { fields: [{ fn: 'max', field: 'key', as: 'type' }] } },
  ],
] as const;

describe('toolsKeyValueAssertNoSecretAggregation', () => {
  describe.each(rejected)('%s', (_name, statement) => {
    it('throws in the queryStatement', () => {
      expect(() => toolsKeyValueAssertNoSecretAggregation(statement as never)).toThrow(
        BadRequestException,
      );
    });

    it('throws in the constraint', () => {
      expect(() => toolsKeyValueAssertNoSecretAggregation(undefined, statement as never)).toThrow(
        BadRequestException,
      );
    });
  });

  it('carries the translation key and does not echo the query', () => {
    try {
      toolsKeyValueAssertNoSecretAggregation({
        aggregation: { fields: [{ fn: 'max', field: 'value', as: 'leakyAlias' }] },
      });
      expect.unreachable();
    } catch (error) {
      const response = (error as BadRequestException).getResponse() as Record<string, unknown>;
      expect(response.statusCode).toBe(400);
      expect(response.translation).toBe('tools.error.keyValueSecretAggregationNotAllowed');
      expect(JSON.stringify(response)).not.toContain('leakyAlias');
    }
  });

  it('allows an aggregation that does not touch the secret column', () => {
    const statement = {
      aggregation: {
        fields: [{ fn: 'count', field: 'id', as: 'total' }],
        groupBy: ['type'],
      },
    } as never;
    expect(() => toolsKeyValueAssertNoSecretAggregation(statement, statement)).not.toThrow();
  });

  it('allows queries without aggregation', () => {
    expect(() => toolsKeyValueAssertNoSecretAggregation()).not.toThrow();
    expect(() =>
      toolsKeyValueAssertNoSecretAggregation({ limit: 1 }, { where: { key: { eq: 'a' } } }),
    ).not.toThrow();
  });
});
