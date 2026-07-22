/**
 * MANUALLY ADDED (add-custom-fields, Group 5) — the generator does not scaffold a repository for
 * the `iam_tag_custom_field_value` satellite table (only the Drizzle schema + relation). Hand-
 * authored following the exact shape of `IamDrizzleTagRepository` (see `catalyst-field-schema` /
 * `catalyst-project-structure`), reusing `DrizzleCatalystRepository`'s generic CRUD — including
 * `upsert()` with a `conflictTarget` option, which is what gives task 5.4-5.9's "one row per
 * (parent, definition)" UNIQUE-upsert semantics (design.md D2 point 1) for free.
 *
 * `iamTagCustomFieldValueTable` is imported from the sibling schema file DIRECTLY, NOT from the
 * `@app/iam/tag` barrel (unlike the generated `IamDrizzleTagRepository`, which does import its
 * table from the barrel). This module is itself re-exported by that barrel, and this module is
 * also imported directly by the get/submit handlers AND by unit specs that mock it — requiring
 * this file first (as a spec does, to register the mock provider) would otherwise re-enter the
 * barrel mid-execution and receive a partially-populated module object, silently breaking
 * NestJS DI resolution for any handler in the same require chain. See the identical note in
 * `iam-get-custom-field-values-tag.handler.ts` for the full reproduction.
 */
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
  type HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { iamTagCustomFieldValueTable } from './iam-drizzle-tag-custom-field-value.schema';

/** Plain-row shape of `iam_tag_custom_field_value`, as read back from Drizzle. */
export interface IamTagCustomFieldValue {
  id: string;
  rowId: number;
  tagId: string;
  definitionId: string;
  valueText: string | null;
  valueNumber: string | null;
  valueDate: string | null;
  valueBoolean: boolean | null;
  valueOptionId: string | null;
  valueOptionIds: string[] | null;
  createdAt: string | null;
  updatedAt: string | null;
}

/** Upsert input — one row per (tagId, definitionId), only the resolved value column set. */
export interface IamUpsertTagCustomFieldValueInput {
  id: string;
  tagId: string;
  definitionId: string;
  valueText?: string | null;
  valueNumber?: string | null;
  valueDate?: string | null;
  valueBoolean?: boolean | null;
  valueOptionId?: string | null;
  valueOptionIds?: string[] | null;
}

@Injectable()
export class IamDrizzleTagCustomFieldValueRepository extends DrizzleCatalystRepository<
  typeof iamTagCustomFieldValueTable.$inferSelect,
  IamTagCustomFieldValue,
  IamUpsertTagCustomFieldValueInput,
  IamUpsertTagCustomFieldValueInput,
  IamUpsertTagCustomFieldValueInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = iamTagCustomFieldValueTable;
    this.queryKey = 'iamTagCustomFieldValue';
    this.aggregateName = 'IamTagCustomFieldValue';
  }

  /**
   * Upsert-by-(tagId, definitionId) — the UNIQUE constraint the generated schema declares
   * (`uniqueIndex('iam_tag_custom_field_value_tag_id_definition_id')`). A resubmitted value for
   * the same pair UPDATEs the existing row instead of inserting a duplicate (design.md D2 point 1
   * / spec "Una sola fila de valor por (padre, definición)").
   *
   * Accepts `handlerMeta` so a caller batching several upserts can thread a single
   * `repositoryOptions.transaction` (callback-scoped `db.transaction`) through every call —
   * the SAME convention the generated services use (`createOptions: handlerMeta?.repositoryOptions`).
   */
  async upsertByTagAndDefinition(
    input: IamUpsertTagCustomFieldValueInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.upsert(input, {
      upsertOptions: {
        ...handlerMeta?.repositoryOptions,
        conflictTarget: ['tagId', 'definitionId'],
      },
    });
  }
}
