/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import {
  ToolsCreateMigrationInput,
  ToolsMigration,
  ToolsUpdateMigrationByIdInput,
  ToolsUpdateMigrationsInput,
} from '@api/graphql.js';
import { toolsMigrationTable } from '@app/tools/migration/infrastructure/drizzle/tools-drizzle-migration.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleMigrationRepository extends DrizzleCatalystRepository<
  typeof toolsMigrationTable.$inferSelect,
  ToolsMigration,
  ToolsCreateMigrationInput,
  ToolsUpdateMigrationByIdInput,
  ToolsUpdateMigrationsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsMigrationTable;
    this.queryKey = 'toolsMigration';
    this.aggregateName = 'ToolsMigration';
  }
}
