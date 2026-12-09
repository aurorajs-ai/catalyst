/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import {
  FixtureCustomFieldChildDto,
  FixtureUpdateCustomFieldChildrenDto,
} from '@api/fixture/custom-field-child/index.js';
import { FixtureUpdateCustomFieldChildrenHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-children/update')
@Auth('fixture.customFieldChild.update')
export class FixtureUpdateCustomFieldChildrenController {
  constructor(private readonly handler: FixtureUpdateCustomFieldChildrenHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-children' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureCustomFieldChildDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateCustomFieldChildrenDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
