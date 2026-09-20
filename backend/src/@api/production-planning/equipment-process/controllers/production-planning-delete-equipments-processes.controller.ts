/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcessDto } from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningDeleteEquipmentsProcessesHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipments-processes/delete')
@Auth('productionPlanning.equipmentProcess.delete')
export class ProductionPlanningDeleteEquipmentsProcessesController {
  constructor(private readonly handler: ProductionPlanningDeleteEquipmentsProcessesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete equipments-processes in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [ProductionPlanningEquipmentProcessDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
