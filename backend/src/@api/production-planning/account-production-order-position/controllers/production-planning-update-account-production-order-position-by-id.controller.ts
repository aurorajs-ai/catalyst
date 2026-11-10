/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.module.yaml
 */
import {
  ProductionPlanningAccountProductionOrderPositionDto,
  ProductionPlanningUpdateAccountProductionOrderPositionByIdDto,
} from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningUpdateAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/account-production-order-position/update')
@Auth('productionPlanning.accountProductionOrderPosition.update')
export class ProductionPlanningUpdateAccountProductionOrderPositionByIdController {
  constructor(
    private readonly handler: ProductionPlanningUpdateAccountProductionOrderPositionByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update account-production-order-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningAccountProductionOrderPositionDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateAccountProductionOrderPositionByIdDto,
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
