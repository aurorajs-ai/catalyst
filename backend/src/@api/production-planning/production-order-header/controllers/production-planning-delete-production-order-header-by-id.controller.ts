/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProductionOrderHeaderDto } from '@api/production-planning/production-order-header/index.js';
import { ProductionPlanningDeleteProductionOrderHeaderByIdHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-header/delete')
@Auth('productionPlanning.productionOrderHeader.delete')
export class ProductionPlanningDeleteProductionOrderHeaderByIdController {
  constructor(private readonly handler: ProductionPlanningDeleteProductionOrderHeaderByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete production-order-header by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningProductionOrderHeaderDto,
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
