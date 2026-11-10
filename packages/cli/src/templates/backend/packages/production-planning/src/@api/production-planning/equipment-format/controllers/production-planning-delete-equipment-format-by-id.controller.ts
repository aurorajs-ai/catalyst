/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-format.module.yaml
 */
import { ProductionPlanningEquipmentFormatDto } from '@api/production-planning/equipment-format/index.js';
import { ProductionPlanningDeleteEquipmentFormatByIdHandler } from '@app/production-planning/equipment-format/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] equipment-format')
@Controller('production-planning/equipment-format/delete')
@Auth('productionPlanning.equipmentFormat.delete')
export class ProductionPlanningDeleteEquipmentFormatByIdController {
  constructor(private readonly handler: ProductionPlanningDeleteEquipmentFormatByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete equipment-format by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: ProductionPlanningEquipmentFormatDto,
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
