/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import {
  ProductionPlanningProductionOrderHeaderDto,
  ProductionPlanningUpdateProductionOrderHeaderByIdDto,
} from '@api/production-planning/production-order-header/index.js';
import { ProductionPlanningUpdateProductionOrderHeaderByIdHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-header/update')
@Auth('productionPlanning.productionOrderHeader.update')
export class ProductionPlanningUpdateProductionOrderHeaderByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateProductionOrderHeaderByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update production-order-header by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProductionOrderHeaderDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProductionOrderHeaderByIdDto,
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
