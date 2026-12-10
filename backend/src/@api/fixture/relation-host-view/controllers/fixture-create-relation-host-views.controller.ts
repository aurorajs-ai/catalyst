/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import {
  FixtureCreateRelationHostViewDto,
  FixtureRelationHostViewDto,
} from '@api/fixture/relation-host-view/index.js';
import { FixtureCreateRelationHostViewsHandler } from '@app/fixture/relation-host-view/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] relation-host-view')
@Controller('fixture/relation-host-views/create')
@Auth('fixture.relationHostView.create')
export class FixtureCreateRelationHostViewsController {
  constructor(private readonly handler: FixtureCreateRelationHostViewsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create relation-host-views in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureRelationHostViewDto],
  })
  @ApiBody({ type: [FixtureCreateRelationHostViewDto] })
  async main(
    @Body() payload: FixtureCreateRelationHostViewDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
