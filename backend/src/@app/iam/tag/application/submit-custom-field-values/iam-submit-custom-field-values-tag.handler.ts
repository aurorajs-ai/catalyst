/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 5, tasks 5.4-5.5/5.12-5.15) per
 * `catalyst-handler-composer`'s additionalApis refinement phases:
 *  - Phase 1 (payload) — `IamSubmitCustomFieldValuesInput` replaces the CLI's default
 *    `IamUpdateTagByIdInput` guess (this operation has nothing to do with the tag's own fields).
 *  - Phase 4 (services) — injects the cross-BC read port (`IIamCustomFieldDefinitionReader`,
 *    design.md D1) and the hand-written value repository.
 *  - Phase 5 (business logic) — resolves + validates + routes + rounds + upserts.
 *
 * Order of operations, all BEFORE any write (no partial writes on rejection):
 *  1. Resolve every submitted `definitionId` via the port, scoped to entityType `"IamTag"`
 *     (tasks 5.12/5.13 — an unknown/inactive/unassociated definition rejects explicitly via the
 *     port's own `NotFoundException`, never a silent default).
 *  2. Resolve the full REQUIRED set for `"IamTag"` and verify the submission leaves none of them
 *     null/absent (tasks 5.14/5.15, design.md D6 / FIX F3). NOT enforced inside the parent tag's
 *     generated create handler — this is the value-submission boundary the spec calls for.
 *  3. Route + round each value into its typed column (tasks 5.4-5.7), then — for SELECT/
 *     MULTISELECT definitions — verify every submitted option id is a member of the
 *     definition's OWN active option catalog (judgment-day Round 1, issue 3): an id belonging
 *     to a different definition, or a soft-deleted option, is rejected BEFORE any write instead
 *     of being persisted silently.
 *  4. Upsert (tagId, definitionId) for every resolved value INSIDE A SINGLE `db.transaction` —
 *     a mid-batch failure rolls back every prior upsert of the SAME submission instead of
 *     leaving a partial write (judgment-day Round 1, issue 4). See
 *     `IamDrizzleTagCustomFieldValueRepository.upsertByTagAndDefinition`.
 */
import { randomUUID } from 'node:crypto';

import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';
import { IAM_TAG_ENTITY_TYPE } from '@app/iam/tag/domain';
import { DRIZZLE_CONNECTION, type HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IAM_CUSTOM_FIELD_DEFINITION_READER,
  IamCustomFieldDefinition,
  IIamCustomFieldDefinitionReader,
} from '@bridges/iam/custom-field';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';

// Relative import — see the comment in `iam-get-custom-field-values-tag.handler.ts` on why the
// `@app/iam/tag` barrel must NOT be used here (circular require -> undefined DI param).
import { IamDrizzleTagCustomFieldValueRepository } from '../../infrastructure/drizzle/iam-drizzle-tag-custom-field-value.repository';
import {
  routeCustomFieldValueToColumn,
  type IamTagCustomFieldValueColumns,
} from './route-custom-field-value-to-column';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler needs (kept
 * structural so unit tests mock it without a live Postgres) — the same shape
 * `HubCreateAppHandler` uses. The callback-scoped `tx` handle travels through
 * `repositoryOptions.transaction` (design D3/D6 convention).
 */
interface IamTagTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

export interface IamCustomFieldValueSubmission {
  definitionId: string;
  value: unknown;
}

export interface IamSubmitCustomFieldValuesInput {
  tagId: string;
  values: IamCustomFieldValueSubmission[];
}

@Injectable()
export class IamSubmitCustomFieldValuesTagHandler {
  constructor(
    @Inject(IAM_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IIamCustomFieldDefinitionReader,
    // Explicit @Inject(token) — see the identical comment in
    // iam-get-custom-field-values-tag.handler.ts (ts-jest isolatedModules import-elision gotcha).
    @Inject(IamDrizzleTagCustomFieldValueRepository)
    private readonly repository: IamDrizzleTagCustomFieldValueRepository,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: IamTagTransactionalConnection,
  ) {}

  async main(payload: IamSubmitCustomFieldValuesInput): Promise<boolean> {
    const { tagId, values } = payload;

    // 1. Resolve every submitted definition — propagates the port's NotFoundException
    // (unknown / soft-deleted / not associated with "IamTag") instead of defaulting silently.
    const resolved = await Promise.all(
      values.map(async (submission) => ({
        submission,
        definition: await this.definitionReader.resolveDefinition(
          submission.definitionId,
          IAM_TAG_ENTITY_TYPE,
        ),
      })),
    );

    // 2. Required check BEFORE any write — the full required set for the entity type, not just
    // the definitions the caller happened to submit (task 5.14/5.15, F3).
    const requiredDefinitions =
      await this.definitionReader.listRequiredDefinitions(IAM_TAG_ENTITY_TYPE);
    const missing = requiredDefinitions.filter((required) => {
      const submitted = values.find((value) => value.definitionId === required.id);
      // Fresh-context review finding: an empty array (a MULTISELECT with nothing selected) must
      // be treated the same as absent/null for a REQUIRED definition — Array.isArray + length
      // check catches `[]` without affecting non-array values (0, false, '' still count as
      // "present": only null/undefined/[] mean "nothing was actually provided").
      return (
        !submitted ||
        submitted.value === null ||
        submitted.value === undefined ||
        (Array.isArray(submitted.value) && submitted.value.length === 0)
      );
    });
    if (missing.length > 0) {
      throw new BadRequestException({
        message: `Missing required custom field value(s) for IamTag: ${missing
          .map((definition) => definition.key)
          .join(', ')}`,
        translation: 'iam.error.customFieldValueRequired',
        placeholders: { keys: missing.map((definition) => definition.key).join(', ') },
      });
    }

    // 3. Route + round every value, and — for SELECT/MULTISELECT — verify option membership.
    // ALL of this runs BEFORE any write: a rejection here must leave zero rows touched.
    const toPersist = await Promise.all(
      resolved.map(async ({ submission, definition }) => {
        const columns = routeCustomFieldValueToColumn(definition, submission.value);
        await this.assertOptionMembership(definition, columns);
        return { submission, columns };
      }),
    );

    // 4. Upsert every resolved value INSIDE A SINGLE transaction — a mid-batch failure rolls
    // back every prior upsert of this SAME submission (issue 4). `id` only matters for the
    // initial INSERT branch of the upsert — the UNIQUE(tagId, definitionId) conflict target is
    // what makes a resubmission update the existing row (design.md D2 point 1).
    await this.db.transaction(async (tx) => {
      const handlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };
      for (const { submission, columns } of toPersist) {
        await this.repository.upsertByTagAndDefinition(
          {
            id: randomUUID(),
            tagId,
            definitionId: submission.definitionId,
            ...columns,
          },
          handlerMeta,
        );
      }
    });

    return true;
  }

  /**
   * Task (judgment-day Round 1, issue 3): a SELECT/MULTISELECT value routed onto
   * `valueOptionId`/`valueOptionIds` MUST be a member of `definition`'s OWN active option
   * catalog — otherwise an option id belonging to a different definition (or a soft-deleted
   * option) would persist silently. Rejects (fail closed) BEFORE any write.
   */
  private async assertOptionMembership(
    definition: IamCustomFieldDefinition,
    columns: IamTagCustomFieldValueColumns,
  ): Promise<void> {
    if (definition.type === ToolsCustomFieldDefinitionTypeEnum.SELECT) {
      if (columns.valueOptionId === null) return;
      await this.assertKnownOptionIds(definition, [columns.valueOptionId]);
      return;
    }

    if (definition.type === ToolsCustomFieldDefinitionTypeEnum.MULTISELECT) {
      if (columns.valueOptionIds === null) return;
      await this.assertKnownOptionIds(definition, columns.valueOptionIds);
    }
  }

  private async assertKnownOptionIds(
    definition: IamCustomFieldDefinition,
    optionIds: readonly string[],
  ): Promise<void> {
    const activeOptionIds = new Set(await this.definitionReader.listActiveOptionIds(definition.id));
    const unknown = optionIds.filter((optionId) => !activeOptionIds.has(optionId));
    if (unknown.length === 0) return;

    throw new BadRequestException({
      message: `Custom field "${definition.key}" received option id(s) not in its active option catalog: ${unknown.join(', ')}`,
      translation: 'iam.error.customFieldValueInvalidOption',
      placeholders: { key: definition.key, optionIds: unknown.join(', ') },
    });
  }
}
