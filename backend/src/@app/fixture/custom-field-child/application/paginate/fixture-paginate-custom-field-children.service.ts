/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChild, FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldChildRepository } from '@app/fixture/custom-field-child/infrastructure/drizzle/fixture-drizzle-custom-field-child.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateCustomFieldChildrenService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldChildRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureCustomFieldChild>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return {
      total: pagination.total,
      count: pagination.count,
      rows: pagination.rows.map((row) => {
        let flattened = row;
        flattened = this.flattenParentI18n(flattened);

        return flattened;
      }),
    };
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
