/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import {
  ProductionPlanningProductionOrderPositionDto,
  ProductionPlanningUpdateProductionOrderPositionByIdDto,
} from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningUpdateProductionOrderPositionByIdHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/update')
@Auth('productionPlanning.productionOrderPosition.update')
export class ProductionPlanningUpdateProductionOrderPositionByIdController {
  constructor(
    private readonly handler: ProductionPlanningUpdateProductionOrderPositionByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update production-order-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProductionOrderPositionDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProductionOrderPositionByIdDto,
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
