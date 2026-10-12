/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import { ProductionPlanningEquipmentProcessDto } from '@api/production-planning/equipment-process/index.js';
import { ProductionPlanningDeleteEquipmentProcessByIdHandler } from '@app/production-planning/equipment-process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-process')
@Controller('production-planning/equipment-process/delete')
@Auth('productionPlanning.equipmentProcess.delete')
export class ProductionPlanningDeleteEquipmentProcessByIdController {
  constructor(private readonly handler: ProductionPlanningDeleteEquipmentProcessByIdHandler) {}

  @Delete(':equipmentId/:processId')
  @ApiOperation({ summary: 'Delete equipment-process by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningEquipmentProcessDto,
  })
  async main(
    @Param('equipmentId') equipmentId: string,
    @Param('processId') processId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(equipmentId, processId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
