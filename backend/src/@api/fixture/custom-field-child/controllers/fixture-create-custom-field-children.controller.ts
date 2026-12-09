/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCreateCustomFieldChildDto,
  FixtureCustomFieldChildDto,
} from '@api/fixture/custom-field-child/index.js';
import { FixtureCreateCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-children/create')
@Auth('fixture.customFieldChild.create')
export class FixtureCreateCustomFieldChildrenController {
  constructor(private readonly handler: FixtureCreateCustomFieldChildrenHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create custom-field-children in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FixtureCustomFieldChildDto],
  })
  @ApiBody({ type: [FixtureCreateCustomFieldChildDto] })
  async main(
    @Body() payload: FixtureCreateCustomFieldChildDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
