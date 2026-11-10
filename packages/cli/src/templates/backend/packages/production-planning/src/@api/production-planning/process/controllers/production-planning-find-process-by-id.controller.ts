/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.module.yaml
 */
import { ProductionPlanningProcessDto } from '@api/production-planning/process/index.js';
import { ProductionPlanningFindProcessByIdHandler } from '@app/production-planning/process/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] process')
@Controller('production-planning/process/find')
@Auth('productionPlanning.process.get')
export class ProductionPlanningFindProcessByIdController {
  constructor(private readonly handler: ProductionPlanningFindProcessByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find process by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: ProductionPlanningProcessDto,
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
