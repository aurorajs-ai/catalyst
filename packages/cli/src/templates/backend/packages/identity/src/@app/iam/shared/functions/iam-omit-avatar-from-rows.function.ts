/**
 * Returns the rows of a listing page without the profile photo, so a page of rows never carries the
 * images (up to ~87 KB of base64 each). `avatarPath` names where the photo sits in a row: `['avatar']`
 * for a user row, `['user', 'avatar']` for an account row that loaded its `user` relation.
 *
 * The Query DSL has no projection, so this is the one point where a page can be kept light. Rows
 * are copied along the path, never mutated.
 */
export function iamOmitAvatarFromRows<Row extends object>(
  rows: Row[],
  avatarPath: readonly [string, ...string[]],
): Row[] {
  return rows.map((row) => omitAtPath(row, avatarPath));
}

function omitAtPath<T extends object>(node: T, path: readonly string[]): T {
  const [key, ...rest] = path;
  if (!(key in node)) return node;

  const copy = { ...node } as Record<string, unknown>;
  if (rest.length === 0) {
    delete copy[key];
    return copy as T;
  }

  const child = copy[key];
  if (child !== null && typeof child === 'object') {
    copy[key] = omitAtPath(child, rest);
  }

  return copy as T;
}
