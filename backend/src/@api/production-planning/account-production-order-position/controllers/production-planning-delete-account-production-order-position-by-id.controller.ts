/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/account-production-order-position.aurora.yaml
 */
import { ProductionPlanningAccountProductionOrderPositionDto } from '@api/production-planning/account-production-order-position/index.js';
import { ProductionPlanningDeleteAccountProductionOrderPositionByIdHandler } from '@app/production-planning/account-production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] account-production-order-position')
@Controller('production-planning/account-production-order-position/delete')
@Auth('productionPlanning.accountProductionOrderPosition.delete')
export class ProductionPlanningDeleteAccountProductionOrderPositionByIdController {
  constructor(
    private readonly handler: ProductionPlanningDeleteAccountProductionOrderPositionByIdHandler,
  ) {}

  @Delete(':accountId/:productionOrderPositionId')
  @ApiOperation({ summary: 'Delete account-production-order-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningAccountProductionOrderPositionDto,
  })
  async main(
    @Param('accountId') accountId: string,
    @Param('productionOrderPositionId') productionOrderPositionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(accountId, productionOrderPositionId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
