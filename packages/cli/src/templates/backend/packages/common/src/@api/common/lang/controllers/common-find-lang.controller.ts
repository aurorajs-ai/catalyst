/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { CommonLangDto } from '@api/common/lang/index.js';
import { CommonFindLangHandler } from '@app/common/lang/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[common] lang')
@Controller('common/lang/find')
@Auth('common.lang.get')
export class CommonFindLangController {
  constructor(private readonly handler: CommonFindLangHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find lang according to query' })
  @ApiOkResponse({ description: 'The record has been successfully created.', type: CommonLangDto })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
