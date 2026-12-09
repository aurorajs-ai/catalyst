/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixtureFindCustomFieldChildService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FixtureCustomFieldChild> {
    const customFieldChild = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (!customFieldChild) return customFieldChild;

    let flattened = customFieldChild;
    flattened = this.flattenParentI18n(flattened);

    return flattened;
  }

  // Flattens the joined `customFieldParentI18n` companion row of the `parent`
  // relation — the related sub-record exposes the translated fields as top-level scalars, not
  // nested under the companion relation.
  private flattenParentI18n(
    row: FixtureCustomFieldChild & {
      parent?:
        | (FixtureCustomFieldParent & {
            customFieldParentI18n?: Pick<FixtureCustomFieldParent, 'name'>[];
          })
        | null;
    },
  ): FixtureCustomFieldChild {
    if (!row.parent) return row;

    const { customFieldParentI18n, ...parent } = row.parent;
    const { name } = customFieldParentI18n?.[0] ?? {};

    return { ...row, parent: { ...parent, name } };
  }
}
