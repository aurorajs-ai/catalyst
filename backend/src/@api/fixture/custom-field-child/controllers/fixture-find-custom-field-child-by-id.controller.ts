/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { FixtureCustomFieldChildDto } from '@api/fixture/custom-field-child/index.js';
import { FixtureFindCustomFieldChildByIdHandler } from '@app/fixture/custom-field-child/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fixture] custom-field-child')
@Controller('fixture/custom-field-child/find')
@Auth('fixture.customFieldChild.get')
export class FixtureFindCustomFieldChildByIdController {
  constructor(private readonly handler: FixtureFindCustomFieldChildByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find custom-field-child by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FixtureCustomFieldChildDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
