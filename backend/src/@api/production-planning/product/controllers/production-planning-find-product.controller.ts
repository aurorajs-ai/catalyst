/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.module.yaml
 */
import { ProductionPlanningProductDto } from '@api/production-planning/product/index.js';
import { ProductionPlanningFindProductHandler } from '@app/production-planning/product/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] product')
@Controller('production-planning/product/find')
@Auth('productionPlanning.product.get')
export class ProductionPlanningFindProductController {
  constructor(private readonly handler: ProductionPlanningFindProductHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find product according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningProductDto,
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
