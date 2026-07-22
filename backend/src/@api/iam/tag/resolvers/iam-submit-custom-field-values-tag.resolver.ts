/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 1, task 1.10) per `catalyst-handler-composer`'s
 * additionalApis refinement Phase 1 (payload) — the CLI's default `IamUpdateTagByIdInput` guess
 * replaced by `IamSubmitCustomFieldValuesTagInput`, mirroring the REST-side
 * `IamSubmitCustomFieldValuesTagDto` refinement (task 5.5) and the SDL addition in
 * `iam-tag.graphql`. `constraint`/`timezone`/`auditing` dropped — the actual handler
 * (`IamSubmitCustomFieldValuesTagHandler`) takes only the payload; keeping the generic extra
 * args would silently no-op them. `@Auth('iam.tag.update')` kept as-is — same permission gate as
 * the parent's own edit (no separate ACL for custom field values).
 */
import { IamSubmitCustomFieldValuesTagInput } from '@api/graphql';
import { IamSubmitCustomFieldValuesTagHandler } from '@app/iam/tag';
import { Auth } from '@aurora/decorators';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.update')
export class IamSubmitCustomFieldValuesTagResolver {
  constructor(private readonly handler: IamSubmitCustomFieldValuesTagHandler) {}

  @Mutation('iamSubmitCustomFieldValuesTag')
  async main(@Args('payload') payload: IamSubmitCustomFieldValuesTagInput): Promise<boolean> {
    // Explicit field-by-field mapping (not a passthrough): the GraphQL-generated
    // `IamCustomFieldValueSubmissionInput.value` is an OPTIONAL nullable field (SDL `value: JSON`
    // has no `!`), while the handler's own `IamCustomFieldValueSubmission.value` is a REQUIRED
    // `unknown` — TS treats "optional vs required" as a structural mismatch regardless of the
    // required side being `unknown`. Rebuilding the literal makes the key unconditionally
    // present, satisfying the handler's contract without touching its (Group 5) type.
    return await this.handler.main({
      tagId: payload.tagId,
      values: payload.values.map((value) => ({
        definitionId: value.definitionId,
        value: value.value,
      })),
    });
  }
}
