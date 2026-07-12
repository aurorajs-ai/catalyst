/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */

import { IamTag } from '@api/graphql';
import { Parent, ResolveField, Resolver } from '@nestjs/graphql';

/**
 * Field resolver stub for IamTag.customFieldValues (hasCustomFields: true).
 * Design.md D2, point 4 — the actual query wiring (fetching value rows for
 * the parent by tagId) is intentionally NOT emitted here:
 * it depends on a read-side handler/repository this generator does not yet
 * scaffold for the satellite table. Replace the body once that lands.
 */
// Schema-first: @api/graphql.ts emits plain TS interfaces (no runtime classes), so the
// code-first Resolver(() => Type) form does not compile (TS2693). Use the string overload.
@Resolver('IamTag')
export class IamTagCustomFieldValueResolver {
  @ResolveField('customFieldValues')
  async customFieldValues(@Parent() parent: IamTag): Promise<unknown[]> {
    void parent;
    return [];
  }
}
