import type {
  ToolsAgentValueDifference,
  ToolsAgentValueLocation,
} from './tools-compare-agent-values.function.js';

/**
 * The expected values of a case: the final values, without expecting a value for any discarded
 * difference. A discarded extra item of the answer stays as its key alone, so that answering it
 * is not counted against a version.
 */
export function toolsBuildAgentExpectedValues(
  finalValues: unknown,
  discarded: ToolsAgentValueDifference[],
): Record<string, unknown> {
  const expected = structuredClone(finalValues) as Record<string, unknown>;
  const parentOf = (location: ToolsAgentValueLocation): any =>
    location.slice(0, -1).reduce<any>((node, segment) => node[segment], expected);
  const removedItems: ToolsAgentValueLocation[] = [];
  const addedItems: { list: unknown[]; item: unknown }[] = [];

  for (const difference of discarded) {
    const { location } = difference;
    if (difference.kind === 'extraItem') {
      const list = parentOf([...location, 0]) as unknown[];
      addedItems.push({ list, item: difference.placeholder });
    } else if (typeof location.at(-1) === 'number') {
      removedItems.push(location);
    } else {
      delete parentOf(location)[location.at(-1)!];
    }
  }

  // The last items first, so that removing one does not move those still to remove.
  removedItems
    .sort((left, right) => (right.at(-1) as number) - (left.at(-1) as number))
    .forEach((location) => parentOf(location).splice(location.at(-1) as number, 1));
  addedItems.forEach(({ list, item }) => list.push(item));

  return expected;
}
