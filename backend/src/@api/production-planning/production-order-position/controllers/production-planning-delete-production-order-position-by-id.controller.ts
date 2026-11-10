/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position.module.yaml
 */
import { ProductionPlanningProductionOrderPositionDto } from '@api/production-planning/production-order-position/index.js';
import { ProductionPlanningDeleteProductionOrderPositionByIdHandler } from '@app/production-planning/production-order-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-position')
@Controller('production-planning/production-order-position/delete')
@Auth('productionPlanning.productionOrderPosition.delete')
export class ProductionPlanningDeleteProductionOrderPositionByIdController {
  constructor(
    private readonly handler: ProductionPlanningDeleteProductionOrderPositionByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete production-order-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningProductionOrderPositionDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
