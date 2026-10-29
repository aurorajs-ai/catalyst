import { QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

const SECRET_COLUMN = 'value';
// An alias of `type` would make an aggregated row look non-SECRET to the per-row mask.
const FORBIDDEN_ALIASES: readonly string[] = [SECRET_COLUMN, 'type'];

const referencesSecretColumn = (statement?: QueryStatement): boolean => {
  const aggregation = statement?.aggregation;
  if (!aggregation) return false;

  return (
    (aggregation.groupBy ?? []).includes(SECRET_COLUMN) ||
    (aggregation.fields ?? []).some(
      (field) => field.field === SECRET_COLUMN || FORBIDDEN_ALIASES.includes(field.as ?? ''),
    )
  );
};

/**
 * Rejects a key-value read whose `queryStatement` or `constraint` reaches the secret column
 * through the aggregation block (aggregated, grouped by, or aliased over `value`/`type`), because
 * the per-row mask cannot see a value that comes back under another name. Other aggregations pass.
 * The error never echoes the query.
 */
export function toolsKeyValueAssertNoSecretAggregation(
  queryStatement?: QueryStatement,
  constraint?: QueryStatement,
): void {
  if (referencesSecretColumn(queryStatement) || referencesSecretColumn(constraint)) {
    throw new BadRequestException({
      statusCode: 400,
      message:
        'Aggregating the value column or aliasing an aggregate as value or type is not allowed',
      translation: 'tools.error.keyValueSecretAggregationNotAllowed',
      placeholders: {},
    });
  }
}
