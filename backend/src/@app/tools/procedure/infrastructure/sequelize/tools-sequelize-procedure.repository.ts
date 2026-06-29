/**
 * @aurora-catalyst-generated
 * @source cliter/tools/procedure.aurora.yaml
 */
import {
  ToolsCreateProcedureInput,
  ToolsProcedure,
  ToolsUpdateProcedureByIdInput,
  ToolsUpdateProceduresInput,
} from '@api/graphql';
import { ToolsProcedureModel } from '@app/tools/procedure';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ToolsSequelizeProcedureRepository extends SequelizeCatalystRepository<
  ToolsProcedureModel,
  ToolsProcedure,
  ToolsCreateProcedureInput,
  ToolsUpdateProcedureByIdInput,
  ToolsUpdateProceduresInput
> {
  constructor(
    @InjectModel(ToolsProcedureModel)
    public readonly repository: typeof ToolsProcedureModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
