import { BadRequestException } from '@nestjs/common';
import {
  iamResolveMetaListRequest,
  type IamMetaListCatalog,
} from './iam-resolve-meta-list-request.function.js';

// A test catalog: the production one has no object entry yet.
const isPrimitiveTag = (item: unknown) => typeof item === 'string' && /^[a-z]+$/.test(item);
const isPerson = (item: unknown) =>
  typeof item === 'object' &&
  item !== null &&
  typeof (item as { person?: { id?: unknown } }).person?.id === 'number';

const catalog: IamMetaListCatalog = {
  tags: { validate: isPrimitiveTag },
  people: { validate: isPerson, identityPath: 'person.id' },
};

const refusal = (key: unknown, items: unknown) => {
  try {
    iamResolveMetaListRequest(catalog, key as string, items);
  } catch (error) {
    return error;
  }
  return undefined;
};

describe('iamResolveMetaListRequest', () => {
  it('returns the entry and the items as a list, wrapping a single item', () => {
    const resolved = iamResolveMetaListRequest(catalog, 'tags', 'abc');

    expect(resolved.entry).toBe(catalog.tags);
    expect(resolved.items).toEqual(['abc']);
  });

  it('keeps a list of items as it is and exposes the identity path of the entry', () => {
    const items = [{ person: { id: 1 } }, { person: { id: 2 } }];

    const resolved = iamResolveMetaListRequest(catalog, 'people', items);

    expect(resolved.items).toEqual(items);
    expect(resolved.entry.identityPath).toBe('person.id');
  });

  it.each([['managedBy'], ['theme'], ['__proto__'], ['constructor'], ['toString'], ['']])(
    'refuses the key %j outside the catalog with the translated 400',
    (key) => {
      const error = refusal(key, 'abc');

      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        translation: 'iam.error.metaKeyNotWritable',
      });
    },
  );

  it('refuses a non-string key', () => {
    expect(refusal(undefined, 'abc')).toBeInstanceOf(BadRequestException);
    expect(refusal(7, 'abc')).toBeInstanceOf(BadRequestException);
  });

  it('refuses the whole request when one item of a list is invalid', () => {
    const error = refusal('tags', ['good', 'Bad One', 'fine']);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      translation: 'iam.error.invalidMetaItem',
    });
  });

  it.each([[undefined], [null]])('refuses a missing or null items value (%j)', (items) => {
    expect(refusal('tags', items)).toBeInstanceOf(BadRequestException);
  });

  it('accepts an empty list: nothing to validate, nothing to write', () => {
    expect(iamResolveMetaListRequest(catalog, 'tags', []).items).toEqual([]);
  });

  it('validates object items with the validator of the entry', () => {
    expect(refusal('people', [{ person: { id: 'x' } }])).toBeInstanceOf(BadRequestException);
    expect(refusal('people', [{ person: { id: 1 } }])).toBeUndefined();
  });
});
