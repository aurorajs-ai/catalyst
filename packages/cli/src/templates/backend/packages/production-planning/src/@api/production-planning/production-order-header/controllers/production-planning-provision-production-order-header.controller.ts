/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-header.aurora.yaml
 */
import { ProductionPlanningProvisionProductionOrderHeaderHandler } from '@app/production-planning/production-order-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Controller, Param, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] production-order-header')
@Controller('production-planning/production-order-header/provision')
@Auth('productionPlanning.productionOrderHeader.update')
export class ProductionPlanningProvisionProductionOrderHeaderController {
  constructor(private readonly handler: ProductionPlanningProvisionProductionOrderHeaderHandler) {}

  @Post(':id')
  @ApiOperation({ summary: 'Provision a production order header (PENDING → PROVISIONED/IN_PROGRESS).' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Param('id') id: string,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(id, { timezone, repositoryOptions: { auditing } });
  }
}
