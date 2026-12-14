/**
 * Pure projection of a rules-engine decision: the `facts` and `rules` JSON the engine records, as a
 * frozen copy, into the values the list and the detail show. No Angular imports on purpose.
 *
 * The JSON is typed `JSON` by the API, so every read is narrowed defensively: a missing or
 * malformed part becomes empty, never an error. Recorded ids (rule, definition, row) are never
 * resolved against the current configuration.
 */
import { type WhereClause } from '@aurora';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecords = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const asText = (value: unknown): string => (typeof value === 'string' ? value : '');

/** Names of the rules that matched, in recorded order, for the list column. */
export const matchedRuleNames = (rules: unknown): string[] =>
  asRecords(rules)
    .filter((rule) => rule['isMatched'] === true && asText(rule['ruleName']) !== '')
    .map((rule) => asText(rule['ruleName']));

/**
 * The item filter is an exact match: `itemId` is a uuid column and `iLike` on it fails in Postgres
 * (`operator does not exist: uuid ~~* unknown`). Every leaf on `itemId` of the compiled `where`
 * becomes `eq` on the trimmed value; a value that is not a complete uuid becomes `eq` on the nil
 * uuid, which no generated id equals, so the list is empty instead of failing.
 *
 * It works on the compiled `where` because `resolveFilter` only reaches custom-field leaves.
 */
export const restrictItemIdFilterToExactMatch = (
  where: WhereClause | undefined,
): WhereClause | undefined => {
  if (where === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(where).map(([key, child]) => {
      if (key === 'and' || key === 'or') {
        return [
          key,
          (child as WhereClause[]).map((item) => restrictItemIdFilterToExactMatch(item)),
        ];
      }
      if (key === 'not') return [key, restrictItemIdFilterToExactMatch(child as WhereClause)];
      if (key === 'itemId' && isRecord(child)) {
        const raw = child['eq'] ?? child['iLike'];
        const value = String(raw ?? '')
          .replace(/^%|%$/g, '')
          .trim();
        return [key, { eq: UUID_PATTERN.test(value) ? value : NIL_UUID }];
      }
      return [key, child];
    }),
  ) as WhereClause;
};
