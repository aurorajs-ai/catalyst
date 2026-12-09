/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCustomFieldChildDto,
  FixtureUpdateCustomFieldChildByIdDto,
} from '@api/fixture/custom-field-child/index.js';
import { FixtureUpsertCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-child/upsert')
@Auth('fixture.customFieldChild.upsert')
export class FixtureUpsertCustomFieldChildController {
  constructor(private readonly handler: FixtureUpsertCustomFieldChildHandler) {}

  @Post()
  @ApiOperation({ summary: 'Upsert custom-field-child' })
  @ApiCreatedResponse({
    description: 'The record has been successfully upserted.',
    type: FixtureCustomFieldChildDto,
  })
  async main(
    @Body() payload: FixtureUpdateCustomFieldChildByIdDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
