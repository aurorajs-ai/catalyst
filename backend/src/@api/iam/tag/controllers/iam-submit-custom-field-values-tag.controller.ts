/**
 * @aurora-catalyst-generated (additionalApis scaffold)
 * @source cliter/iam/tag.aurora.yaml
 *
 * REFINED (add-custom-fields, Group 5, tasks 5.4-5.15) per `catalyst-handler-composer`'s
 * additionalApis refinement (Phase 1 payload): takes `IamSubmitCustomFieldValuesTagDto`, not the
 * CLI's default `IamUpdateTagByIdDto` guess. `@Auth('iam.tag.update')` kept as-is — this is the
 * SAME permission gate as the parent's own edit (task 5.10/5.11: writing custom field values
 * requires exactly the permission that already lets you edit the tag, no separate ACL).
 */
import { IamSubmitCustomFieldValuesTagDto } from '@api/iam/tag';
import { IamSubmitCustomFieldValuesTagHandler } from '@app/iam/tag';
import { Auth } from '@aurora/decorators';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tag/submit-custom-field-values')
@Auth('iam.tag.update')
export class IamSubmitCustomFieldValuesTagController {
  constructor(private readonly handler: IamSubmitCustomFieldValuesTagHandler) {}

  @Post()
  @ApiOperation({ summary: 'Submit custom field values for a tag' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(@Body() payload: IamSubmitCustomFieldValuesTagDto) {
    return await this.handler.main(payload);
  }
}
