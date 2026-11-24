/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParentDto } from '@api/fixture/custom-field-parent/index.js';
import { FixtureDeleteCustomFieldParentsHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parents/delete')
@Auth('fixture.customFieldParent.delete')
export class FixtureDeleteCustomFieldParentsController {
  constructor(private readonly handler: FixtureDeleteCustomFieldParentsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete custom-field-parents in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FixtureCustomFieldParentDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
