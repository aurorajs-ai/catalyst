import { isDeepStrictEqual } from 'node:util';

/**
 * Pure list merge, with no `iam` dependency: another entity can reuse it.
 *
 * Two items are the same item when their identity is deep-equal. The identity is the value at the
 * dot path `identityPath` (`id`, `person.id`) or, without a path, the item itself. Comparison is by
 * value and strict: `1` and `'1'` are different identities.
 */
function identityOf(item: unknown, identityPath?: string): unknown {
  if (!identityPath) return item;

  let value = item;
  for (const segment of identityPath.split('.')) {
    if (typeof value !== 'object' || value === null) return undefined;
    value = (value as Record<string, unknown>)[segment];
  }
  return value;
}

function includesIdentity(list: readonly unknown[], item: unknown, identityPath?: string) {
  const identity = identityOf(item, identityPath);
  return list.some((candidate) => isDeepStrictEqual(identityOf(candidate, identityPath), identity));
}

/**
 * Appends the items whose identity is not in the list yet, in order. A stored item is never
 * replaced, and a repeated identity inside `items` keeps the first. Returns a new list.
 */
export function iamAddListItems(
  list: readonly unknown[],
  items: readonly unknown[],
  identityPath?: string,
): unknown[] {
  const result = [...list];
  for (const item of items) {
    if (!includesIdentity(result, item, identityPath)) result.push(item);
  }
  return result;
}

/** Drops the stored items whose identity is in `items`. Returns a new list. */
export function iamRemoveListItems(
  list: readonly unknown[],
  items: readonly unknown[],
  identityPath?: string,
): unknown[] {
  return list.filter((candidate) => !includesIdentity(items, candidate, identityPath));
}
