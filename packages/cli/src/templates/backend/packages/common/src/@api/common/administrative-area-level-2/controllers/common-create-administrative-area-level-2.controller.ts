/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2Dto,
  CommonCreateAdministrativeAreaLevel2Dto,
} from '@api/common/administrative-area-level-2/index.js';
import { CommonCreateAdministrativeAreaLevel2Handler } from '@app/common/administrative-area-level-2/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] administrative-area-level-2')
@Controller('common/administrative-area-level-2/create')
@Auth('common.administrativeAreaLevel2.create')
export class CommonCreateAdministrativeAreaLevel2Controller {
  constructor(private readonly handler: CommonCreateAdministrativeAreaLevel2Handler) {}

  @Post()
  @ApiOperation({ summary: 'Create administrative-area-level-2' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: CommonAdministrativeAreaLevel2Dto,
  })
  async main(
    @Body() payload: CommonCreateAdministrativeAreaLevel2Dto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
