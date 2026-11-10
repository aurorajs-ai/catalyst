/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.module.yaml
 */
import { ProductionPlanningEquipmentProcessDto } from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningGetEquipmentsProcessesHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipments-processes/get')
@Auth('productionPlanning.equipmentProcess.get')
export class ProductionPlanningGetEquipmentsProcessesController {
  constructor(private readonly handler: ProductionPlanningGetEquipmentsProcessesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get equipments-processes according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [ProductionPlanningEquipmentProcessDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
