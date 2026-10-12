/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import {
  ProductionPlanningRoomDto,
  ProductionPlanningUpdateRoomByIdDto,
} from '@api/production-planning/room/index.js';
import { ProductionPlanningUpdateRoomByIdHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] room')
@Controller('production-planning/room/update')
@Auth('productionPlanning.room.update')
export class ProductionPlanningUpdateRoomByIdController {
  constructor(private readonly handler: ProductionPlanningUpdateRoomByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update room by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: ProductionPlanningRoomDto,
  })
  async main(
    @Body() payload: ProductionPlanningUpdateRoomByIdDto,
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
