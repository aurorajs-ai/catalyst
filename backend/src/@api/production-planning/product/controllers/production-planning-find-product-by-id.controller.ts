/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProductDto } from '@api/production-planning/product/index.js';
import { ProductionPlanningFindProductByIdHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] product')
@Controller('production-planning/product/find')
@Auth('productionPlanning.product.get')
export class ProductionPlanningFindProductByIdController {
  constructor(private readonly handler: ProductionPlanningFindProductByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find product by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningProductDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
