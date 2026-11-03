import { BadRequestException } from '@nestjs/common';

export interface RelationNotQueryableErrorParams {
  /** The relation path exactly as the client sent it (`customFieldValues.customFieldParent`). */
  relation: string;
  /** The aggregate whose `FieldSchema` was being checked when the relation was rejected. */
  aggregate: string;
}

/**
 * A translated 400: the caller asked for a relation the API does not offer. The body carries
 * `statusCode` so the GraphQL pipeline exposes it in `extensions.originalError`. NEVER put a
 * stored value or a driver fragment in `message` — the detail travels in `translation` + `params`.
 */
export class RelationNotQueryableError extends BadRequestException {
  constructor({ relation, aggregate }: RelationNotQueryableErrorParams) {
    super({
      statusCode: 400,
      error: 'Bad Request',
      message: `Relation "${relation}" of ${aggregate} is not available in queries.`,
      translation: 'Errors.RelationNotQueryable',
      params: { relation, aggregate },
    });
  }
}
