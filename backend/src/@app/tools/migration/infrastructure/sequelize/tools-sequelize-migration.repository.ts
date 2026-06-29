/**
 * @aurora-catalyst-generated
 * @source cliter/tools/migration.aurora.yaml
 */
import {
  ToolsCreateMigrationInput,
  ToolsMigration,
  ToolsUpdateMigrationByIdInput,
  ToolsUpdateMigrationsInput,
} from '@api/graphql';
import { ToolsMigrationModel } from '@app/tools/migration';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ToolsSequelizeMigrationRepository extends SequelizeCatalystRepository<
  ToolsMigrationModel,
  ToolsMigration,
  ToolsCreateMigrationInput,
  ToolsUpdateMigrationByIdInput,
  ToolsUpdateMigrationsInput
> {
  constructor(
    @InjectModel(ToolsMigrationModel)
    public readonly repository: typeof ToolsMigrationModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
