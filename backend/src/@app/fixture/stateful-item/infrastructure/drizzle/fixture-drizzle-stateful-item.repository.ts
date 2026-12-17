/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import {
  FixtureCreateStatefulItemInput,
  FixtureStatefulItem,
  FixtureUpdateStatefulItemByIdInput,
  FixtureUpdateStatefulItemsInput,
} from '@api/graphql.js';
import { fixtureStatefulItemTable } from '@app/fixture/stateful-item/infrastructure/drizzle/fixture-drizzle-stateful-item.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
  type LiteralObject,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

@Injectable()
export class FixtureDrizzleStatefulItemRepository extends DrizzleCatalystRepository<
  typeof fixtureStatefulItemTable.$inferSelect,
  FixtureStatefulItem,
  FixtureCreateStatefulItemInput,
  FixtureUpdateStatefulItemByIdInput,
  FixtureUpdateStatefulItemsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = fixtureStatefulItemTable;
    this.queryKey = 'fixtureStatefulItem';
    this.aggregateName = 'FixtureStatefulItem';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  // #region customizations
  /**
   * Reads one item by id with `SELECT ... FOR UPDATE`, so a concurrent resolve of the same item
   * waits until the caller's transaction ends. Pass `options.transaction`: outside a transaction the
   * lock is released as soon as the statement returns. Returns `undefined` when the row is gone.
   *
   * Manually maintained.
   */
  async findByIdForUpdate(
    id: string,
    options?: LiteralObject,
  ): Promise<typeof fixtureStatefulItemTable.$inferSelect | undefined> {
    const [row] = await this.getConnection(options)
      .select()
      .from(fixtureStatefulItemTable)
      .where(eq(fixtureStatefulItemTable.id, id))
      .for('update');

    return row;
  }
  // #endregion
}
