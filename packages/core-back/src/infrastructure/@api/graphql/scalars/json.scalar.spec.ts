import { describe, expect, it } from 'vitest';
import { JsonScalar } from './json.scalar.js';

describe('JsonScalar', () => {
  it.each([
    ['plain text'],
    ['123'],
    ['true'],
    ['{"a":1}'],
    [''],
    [7],
    [false],
    [null],
    [['a']],
    [{ a: 1 }],
  ])('serializes %j as it is', (value) => {
    expect(new JsonScalar().serialize(value)).toEqual(value);
  });
});
