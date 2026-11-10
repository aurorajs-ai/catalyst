/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.module.yaml
 */
import { ProductionPlanningPaginateRoomsHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] room')
@Controller('production-planning/rooms/paginate')
@Auth('productionPlanning.room.get')
export class ProductionPlanningPaginateRoomsController {
  constructor(private readonly handler: ProductionPlanningPaginateRoomsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate rooms' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
