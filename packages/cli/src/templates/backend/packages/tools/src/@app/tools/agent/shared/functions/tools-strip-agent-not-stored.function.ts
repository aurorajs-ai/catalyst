/**
 * A copy of the value without the fields marked as not stored. A path reads `header.total`,
 * `lines[].amount`, or `tags[]` for the items of a list.
 *
 * @rule BR-TOOLS-AGENT-006
 */
export function toolsStripAgentNotStored(value: unknown, paths: string[]): unknown {
  return paths.reduce((kept, path) => strip(kept, path.match(/\[\]|[^.[\]]+/g)!), value);
}

function strip(value: unknown, [segment, ...rest]: string[]): unknown {
  if (segment === '[]') {
    if (!Array.isArray(value)) return value;
    return rest.length === 0 ? [] : value.map((item) => strip(item, rest));
  }

  if (typeof value !== 'object' || value === null || !Object.hasOwn(value, segment)) return value;

  const { [segment]: own, ...others } = value as Record<string, unknown>;

  return rest.length === 0 ? others : { ...value, [segment]: strip(own, rest) };
}
