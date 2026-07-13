/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import {
  ProductionPlanningCreateProductDto,
  ProductionPlanningProductDto,
} from '@api/production-planning/product';
import { ProductionPlanningCreateProductHandler } from '@app/production-planning/product';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] product')
@Controller('production-planning/product/create')
@Auth('productionPlanning.product.create')
export class ProductionPlanningCreateProductController {
  constructor(private readonly handler: ProductionPlanningCreateProductHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create product' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateProductDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
