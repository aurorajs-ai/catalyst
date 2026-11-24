/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDrizzleCustomFieldParentRepository } from '@app/fixture/custom-field-parent/infrastructure/drizzle/fixture-drizzle-custom-field-parent.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FixturePaginateCustomFieldParentsService {
  constructor(private readonly repository: FixtureDrizzleCustomFieldParentRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<FixtureCustomFieldParent>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return {
      total: pagination.total,
      count: pagination.count,
      rows: pagination.rows.map((row) => this.flattenI18n(row)),
    };
  }

  // Flattens the joined `customFieldParentI18n` companion row (design.md D5) — the
  // DTO/GraphQL contract (design.md D6) exposes the translated fields as
  // top-level scalars, not nested under the relation.
  private flattenI18n(
    row: FixtureCustomFieldParent & {
      customFieldParentI18n?: Pick<FixtureCustomFieldParent, 'name'>[];
    },
  ): FixtureCustomFieldParent {
    const { customFieldParentI18n, ...base } = row;
    const { name } = customFieldParentI18n?.[0] ?? {};

    return { ...base, name };
  }
}
