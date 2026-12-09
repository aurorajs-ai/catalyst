import { BadRequestException } from '@nestjs/common';

export interface IamMetaListEntry {
  /** True when the item is acceptable for this list. */
  validate(item: unknown): boolean;
  /** Dot path whose value identifies an object item; absent means items compare by value. */
  identityPath?: string;
}

export type IamMetaListCatalog = Readonly<Record<string, IamMetaListEntry>>;

/**
 * Checks a request to add or remove `meta` list items against a catalog and normalizes `items`
 * (one item or a list) to a list. Refuses the whole request on a key outside the catalog or on any
 * invalid item, before anything is read or written.
 */
export function iamResolveMetaListRequest(
  catalog: IamMetaListCatalog,
  key: string,
  items: unknown,
): { entry: IamMetaListEntry; items: unknown[] } {
  // Own-property check: a bare lookup would resolve keys such as `constructor` to a function.
  if (typeof key !== 'string' || !Object.hasOwn(catalog, key)) {
    throw new BadRequestException({
      statusCode: 400,
      message: `The meta key "${String(key)}" is not writable by the owner`,
      translation: 'iam.error.metaKeyNotWritable',
      params: { key: String(key) },
    });
  }

  const entry = catalog[key];
  const list = Array.isArray(items) ? items : [items];

  if (!list.every((item) => entry.validate(item))) {
    throw new BadRequestException({
      statusCode: 400,
      message: `An item is not valid for the meta key "${key}"`,
      translation: 'iam.error.invalidMetaItem',
      params: { key },
    });
  }

  return { entry, items: list };
}
