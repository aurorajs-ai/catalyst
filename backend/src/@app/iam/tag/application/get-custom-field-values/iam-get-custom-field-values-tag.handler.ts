/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 5, tasks 5.16/5.17) per `catalyst-handler-composer`'s
 * additionalApis refinement phases:
 *  - Phase 1 (payload) — takes `tagId: string` directly (mirrors `IamFindTagByIdHandler`'s `id`
 *    parameter), not the CLI's default `QueryStatement`-only guess for a query op.
 *  - Phase 3 (return type) — a custom result shape (value row + its resolved definition
 *    metadata), not `IamTag[]`.
 *  - Phase 4/5 (services + logic) — injects the cross-BC read port (design.md D1) and the value
 *    repository; implements the "retain + hide" lifecycle (design.md D6 / FIX F5, tasks 5.16/5.17):
 *    a value row whose definition fails to resolve (soft-deleted, or its group disassociated
 *    from "IamTag") is SKIPPED, never destroyed and never thrown for the rest of the list. Once
 *    the definition resolves again (re-association / re-activation), the SAME row re-surfaces —
 *    no extra state to maintain, this falls out naturally from re-running the resolution on read.
 */
import { IAM_TAG_ENTITY_TYPE } from '@app/iam/tag/domain';
import {
  IAM_CUSTOM_FIELD_DEFINITION_READER,
  IamCustomFieldDefinition,
  IIamCustomFieldDefinitionReader,
} from '@bridges/iam/custom-field';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

// Relative import — NOT the `@app/iam/tag` barrel. This module is itself re-exported from that
// barrel; importing the barrel back here closes a circular require (barrel -> this handler ->
// barrel again) and CommonJS hands back a PARTIALLY-initialized module object at that point in
// the cycle. `IamDrizzleTagCustomFieldValueRepository` had not been assigned on the barrel's
// exports object yet, so NestJS's `design:paramtypes` captured `undefined` for this constructor
// parameter — surfacing as "Nest can't resolve dependencies... index [1] appears to be undefined
// at runtime". Confirmed by reproduction: switching to the barrel import broke DI resolution
// even in isolation; reverting to the relative import fixed it. (`@app/iam/tag/domain` is a
// DIFFERENT, deeper barrel with no application-layer imports — safe, no cycle.)
import {
  IamDrizzleTagCustomFieldValueRepository,
  IamTagCustomFieldValue,
} from '../../infrastructure/drizzle/iam-drizzle-tag-custom-field-value.repository';

export interface IamTagCustomFieldValueWithDefinition extends IamTagCustomFieldValue {
  definition: IamCustomFieldDefinition;
}

@Injectable()
export class IamGetCustomFieldValuesTagHandler {
  constructor(
    @Inject(IAM_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IIamCustomFieldDefinitionReader,
    // Explicit @Inject(token) — do NOT rely on design:paramtypes for this parameter. Under
    // ts-jest (isolatedModules per-file transpilation), a class used ONLY as a `private
    // readonly` parameter-property type (never referenced as a bare value elsewhere in the
    // file) can have its import elided from the compiled output, leaving this constructor
    // param `undefined` at runtime ("Nest can't resolve dependencies... index [1] appears to
    // be undefined"). `ts-node`'s full-program compile does NOT hit this, which is why it only
    // reproduced under `pnpm test`. The explicit token sidesteps the type-metadata path entirely.
    @Inject(IamDrizzleTagCustomFieldValueRepository)
    private readonly repository: IamDrizzleTagCustomFieldValueRepository,
  ) {}

  async main(tagId: string): Promise<IamTagCustomFieldValueWithDefinition[]> {
    const rows = await this.repository.get({
      queryStatement: { where: { tagId: { eq: tagId } } },
    });

    const results: IamTagCustomFieldValueWithDefinition[] = [];
    for (const row of rows) {
      try {
        const definition = await this.definitionReader.resolveDefinition(
          row.definitionId,
          IAM_TAG_ENTITY_TYPE,
        );
        results.push({ ...row, definition });
      } catch (error) {
        // Retain + hide (task 5.16/5.17): a soft-deleted definition, or one whose group was
        // disassociated from "IamTag", surfaces as NotFoundException from the port — skip this
        // row silently. The row itself is untouched in the database (never deleted here).
        if (error instanceof NotFoundException) {
          continue;
        }
        throw error;
      }
    }

    return results;
  }
}
