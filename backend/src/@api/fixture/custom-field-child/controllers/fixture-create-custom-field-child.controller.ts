/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCreateCustomFieldChildDto,
  FixtureCustomFieldChildDto,
} from '@api/fixture/custom-field-child/index.js';
import { FixtureCreateCustomFieldChildHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-child/create')
@Auth('fixture.customFieldChild.create')
export class FixtureCreateCustomFieldChildController {
  constructor(private readonly handler: FixtureCreateCustomFieldChildHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-child' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FixtureCustomFieldChildDto,
  })
  async main(
    @Body() payload: FixtureCreateCustomFieldChildDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
