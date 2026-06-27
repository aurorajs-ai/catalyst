/**
 * @aurora-catalyst-generated
 * @source cliter/tools/key-value.aurora.yaml
 */
import {
  ToolsCreateKeyValueInput,
  ToolsKeyValue,
  ToolsUpdateKeyValueByIdInput,
  ToolsUpdateKeyValuesInput,
} from '@api/graphql';
import { ToolsKeyValueModel } from '@app/tools/key-value';
import { AuditingRunner, ICriteria, SequelizeCatalystRepository } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ToolsSequelizeKeyValueRepository extends SequelizeCatalystRepository<
  ToolsKeyValueModel,
  ToolsKeyValue,
  ToolsCreateKeyValueInput,
  ToolsUpdateKeyValueByIdInput,
  ToolsUpdateKeyValuesInput
> {
  constructor(
    @InjectModel(ToolsKeyValueModel)
    public readonly repository: typeof ToolsKeyValueModel,
    public readonly criteria: ICriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
  }
}
