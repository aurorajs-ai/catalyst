/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import {
  FixtureCustomFieldParentDto,
  FixtureUpdateCustomFieldParentsDto,
} from '@api/fixture/custom-field-parent/index.js';
import { FixtureUpdateCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parents/update')
@Auth('fixture.customFieldParent.update')
export class FixtureUpdateCustomFieldParentsController {
  constructor(private readonly handler: FixtureUpdateCustomFieldParentsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update custom-field-parents' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: FixtureCustomFieldParentDto,
  })
  async main(
    @Body('payload') payload: FixtureUpdateCustomFieldParentsDto,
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
