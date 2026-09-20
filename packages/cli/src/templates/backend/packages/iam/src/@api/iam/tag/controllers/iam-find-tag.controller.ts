/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTagDto } from '@api/iam/tag/index.js';
import { IamFindTagHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tag/find')
@Auth('iam.tag.get')
export class IamFindTagController {
  constructor(private readonly handler: IamFindTagHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tag according to query' })
  @ApiOkResponse({ description: 'The record has been successfully created.', type: IamTagDto })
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
