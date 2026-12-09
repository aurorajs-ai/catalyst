/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonCreateLangDto, CommonLangDto } from '@api/common/lang/index.js';
import { CommonCreateLangHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] lang')
@Controller('common/lang/create')
@Auth('common.lang.create')
export class CommonCreateLangController {
  constructor(private readonly handler: CommonCreateLangHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create lang' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: CommonLangDto,
  })
  async main(
    @Body() payload: CommonCreateLangDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
