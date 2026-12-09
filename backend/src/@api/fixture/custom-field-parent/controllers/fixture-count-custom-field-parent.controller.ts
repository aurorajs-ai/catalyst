/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCountCustomFieldParentHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-parent')
@Controller('fixture/custom-field-parent/count')
@Auth('fixture.customFieldParent.get')
export class FixtureCountCustomFieldParentController {
  constructor(private readonly handler: FixtureCountCustomFieldParentHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Count custom-field-parents according to query' })
  @ApiOkResponse({ description: 'The records has been counted successfully.', type: Number })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
