/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamCreateTagDto, IamTagDto } from '@api/iam/tag/index.js';
import { IamCreateTagHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tag/create')
@Auth('iam.tag.create')
export class IamCreateTagController {
  constructor(private readonly handler: IamCreateTagHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tag' })
  @ApiCreatedResponse({ description: 'The record has been successfully created.', type: IamTagDto })
  async main(
    @Body() payload: IamCreateTagDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
