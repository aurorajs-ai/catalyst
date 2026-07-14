/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */

import type { IamTag, IamTagCustomFieldValue } from '@api/graphql';
import { Parent, ResolveField, Resolver } from '@nestjs/graphql';

/**
 * Field resolver for IamTag.customFieldValues (hasCustomFields: true).
 *
 * MANUALLY RECONCILED (surgical fix round 3, hallazgo #0) — this used to be a hardcoded stub
 * that always returned `[]` regardless of `parent` (design.md D2 point 4 left it unwired
 * pending a read-side handler). The satellite-table relation now exists end to end —
 * `IamTagFieldSchema` declares a `customFieldValues` relation entry (task 5.2), the Drizzle
 * relation is whitelisted (`iamRelations.iamTag.relations.customFieldValues`, task 5.3) — so
 * once a caller requests `relations: { customFieldValues: true }` in its `queryStatement`/
 * `constraint`, the repository eager-loads the rows onto `parent`. This resolver only needs to
 * forward what is already there: GraphQL invokes a `@ResolveField` per object for any query that
 * returns a typed `IamTag` (`iamFindTagById`, `iamFindTag`, `iamGetTags`) — NOT for
 * `iamPaginateTags`, whose `Pagination.rows` field is `[JSON]!` (a scalar with no sub-selection),
 * so GraphQL serializes whatever `@Format(IamTagFieldSchema)` already produced on each row
 * without ever calling this resolver; the paginate path relies entirely on the eager-load +
 * recursive `@Format` relation-formatting pipeline, not on this field resolver.
 */
// Schema-first: @api/graphql.ts emits plain TS interfaces (no runtime classes), so the
// code-first Resolver(() => Type) form does not compile (TS2693). Use the string overload.
@Resolver('IamTag')
export class IamTagCustomFieldValueResolver {
  @ResolveField('customFieldValues')
  async customFieldValues(@Parent() parent: IamTag): Promise<IamTagCustomFieldValue[]> {
    return (parent.customFieldValues as IamTagCustomFieldValue[] | undefined) ?? [];
  }
}
