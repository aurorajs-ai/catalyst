/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCustomFieldChildDto,
  FixtureUpdateCustomFieldChildByIdDto,
} from '@api/fixture/custom-field-child/index.js';
import { FixtureUpdateCustomFieldChildByIdHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-child/update')
@Auth('fixture.customFieldChild.update')
export class FixtureUpdateCustomFieldChildByIdController {
  constructor(private readonly handler: FixtureUpdateCustomFieldChildByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-child by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureCustomFieldChildDto,
  })
  async main(
    @Body() payload: FixtureUpdateCustomFieldChildByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
