/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import {
  ProductionPlanningCreateRoomDto,
  ProductionPlanningRoomDto,
} from '@api/production-planning/room/index.js';
import { ProductionPlanningCreateRoomHandler } from '@app/production-planning/room/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[production-planning] room')
@Controller('production-planning/room/create')
@Auth('productionPlanning.room.create')
export class ProductionPlanningCreateRoomController {
  constructor(private readonly handler: ProductionPlanningCreateRoomHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create room' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: ProductionPlanningRoomDto,
  })
  async main(
    @Body() payload: ProductionPlanningCreateRoomDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
