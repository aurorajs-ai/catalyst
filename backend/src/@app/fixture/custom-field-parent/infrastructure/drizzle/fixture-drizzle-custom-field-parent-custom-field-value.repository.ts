/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 *
 * complete-custom-fields-capability, group 1, task 1.4 (design.md D2 point
 * "A value repository"). Thin wrapper over `DrizzleRepositoryBase`'s
 * protected primitives — no aggregate-shaped CRUD surface (this is a
 * satellite table, not a first-class module):
 *  - `upsert` on the UNIQUE(customFieldParentId, definitionId) conflict target;
 *  - `deleteByDefinitionId` removes exactly one (parent, definition) row;
 *  - `findByParentId` reads every persisted row for a parent, for the value
 *    service's required-check on update (D3, resulting state = persisted ⊕ submitted).
 */
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCriteria,
  DrizzleRepositoryBase,
  type DrizzleDatabaseLike,
  type LiteralObject,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { fixtureCustomFieldParentCustomFieldValueTable } from './fixture-drizzle-custom-field-parent-custom-field-value.schema.js';

@Injectable()
export class FixtureDrizzleCustomFieldParentCustomFieldValueRepository extends DrizzleRepositoryBase {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = fixtureCustomFieldParentCustomFieldValueTable;
    this.queryKey = 'fixtureCustomFieldParentCustomFieldValue';
    this.aggregateName = 'FixtureCustomFieldParentCustomFieldValue';
  }

  /** Every persisted value row for `parentId` — the "persisted" half of D3's resulting-state check. */
  async findByParentId(
    parentId: string,
    repositoryOptions?: LiteralObject,
  ): Promise<LiteralObject[]> {
    return this.executeFindMany(
      { where: { customFieldParentId: { eq: parentId } } },
      { repositoryOptions },
    );
  }

  /** Insert-or-update a single value row, keyed by the (customFieldParentId, definitionId) UNIQUE pair. */
  async upsert(data: LiteralObject, repositoryOptions?: LiteralObject): Promise<void> {
    await this.executeUpsert(data, {
      ...repositoryOptions,
      conflictTarget: [
        fixtureCustomFieldParentCustomFieldValueTable.customFieldParentId,
        fixtureCustomFieldParentCustomFieldValueTable.definitionId,
      ],
      conflictUpdateFields: [
        'valueText',
        'valueNumber',
        'valueDate',
        'valueBoolean',
        'valueOptionId',
        'valueOptionIds',
        'valueEncrypted',
        'updatedAt',
      ],
    });
  }

  /** Removes exactly one value row for the (parentId, definitionId) pair — a submitted `value: null` (D3). */
  async deleteByDefinitionId(
    parentId: string,
    definitionId: string,
    repositoryOptions?: LiteralObject,
  ): Promise<void> {
    const translation = this.translateStatement({
      where: {
        customFieldParentId: { eq: parentId },
        definitionId: { eq: definitionId },
      },
    });
    await this.executeDelete(this.compileWhereSql(translation), repositoryOptions);
  }
}
