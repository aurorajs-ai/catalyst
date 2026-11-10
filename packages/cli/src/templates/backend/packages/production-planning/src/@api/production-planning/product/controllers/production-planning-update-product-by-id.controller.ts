/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import {
  ProductionPlanningProductDto,
  ProductionPlanningUpdateProductByIdDto,
} from '@api/production-planning/product/index.js';
import { ProductionPlanningUpdateProductByIdHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] product')
@Controller('production-planning/product/update')
@Auth('productionPlanning.product.update')
export class ProductionPlanningUpdateProductByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateProductByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update product by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningProductDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateProductByIdDto,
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
