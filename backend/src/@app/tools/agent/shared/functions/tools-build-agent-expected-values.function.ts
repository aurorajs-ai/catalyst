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
  const removedItems: { list: unknown[]; index: number }[] = [];
  const addedItems: { list: unknown[]; item: unknown }[] = [];

  for (const difference of discarded) {
    const { location } = difference;
    if (difference.kind === 'extraItem') {
      const list = parentOf([...location, 0]) as unknown[];
      addedItems.push({ list, item: difference.placeholder });
      continue;
    }
    const last = location.at(-1)!;
    // The list is found now: removing an item moves the locations of the ones after it.
    if (typeof last === 'number') removedItems.push({ list: parentOf(location), index: last });
    else delete parentOf(location)[last];
  }

  // The last items first, so that removing one does not move those still to remove.
  removedItems
    .sort((left, right) => right.index - left.index)
    .forEach(({ list, index }) => list.splice(index, 1));
  addedItems.forEach(({ list, item }) => list.push(item));

  return expected;
}
