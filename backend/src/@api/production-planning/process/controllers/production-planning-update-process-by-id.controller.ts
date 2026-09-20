/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import {
  ProductionPlanningProcessDto,
  ProductionPlanningUpdateProcessByIdDto,
} from '@api/production-planning/process/index.js';
import { ProductionPlanningUpdateProcessByIdHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] process')
@Controller('production-planning/process/update')
@Auth('productionPlanning.process.update')
export class ProductionPlanningUpdateProcessByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateProcessByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update process by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProcessDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProcessByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
