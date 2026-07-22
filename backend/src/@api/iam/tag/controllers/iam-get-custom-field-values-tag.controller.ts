/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 5, task 5.16/5.17) per `catalyst-handler-composer`'s
 * additionalApis refinement (Phase 1 payload, Phase 3 return type): takes `tagId` as a path
 * param (mirrors `IamFindTagByIdController`), returns the value rows + resolved definition
 * metadata instead of the CLI's default `IamTag[]` guess. `@Auth('iam.tag.get')` kept as-is —
 * this is the SAME permission gate as the parent's own read (task 5.10/5.11: no separate ACL).
 */
import { IamGetCustomFieldValuesTagHandler } from '@app/iam/tag';
import { Auth } from '@aurora/decorators';
import { Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tag/get-custom-field-values')
@Auth('iam.tag.get')
export class IamGetCustomFieldValuesTagController {
  constructor(private readonly handler: IamGetCustomFieldValuesTagHandler) {}

  @Post(':tagId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Get custom field values for a tag' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.' })
  async main(@Param('tagId') tagId: string) {
    return await this.handler.main(tagId);
  }
}
