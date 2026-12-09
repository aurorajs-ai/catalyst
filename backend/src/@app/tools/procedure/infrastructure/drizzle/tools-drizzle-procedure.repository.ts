/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import {
  ToolsCreateProcedureInput,
  ToolsProcedure,
  ToolsUpdateProcedureByIdInput,
  ToolsUpdateProceduresInput,
} from '@api/graphql.js';
import { toolsProcedureTable } from '@app/tools/procedure/infrastructure/drizzle/tools-drizzle-procedure.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class ToolsDrizzleProcedureRepository extends DrizzleCatalystRepository<
  typeof toolsProcedureTable.$inferSelect,
  ToolsProcedure,
  ToolsCreateProcedureInput,
  ToolsUpdateProcedureByIdInput,
  ToolsUpdateProceduresInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = toolsProcedureTable;
    this.queryKey = 'toolsProcedure';
    this.aggregateName = 'ToolsProcedure';
  }
}
