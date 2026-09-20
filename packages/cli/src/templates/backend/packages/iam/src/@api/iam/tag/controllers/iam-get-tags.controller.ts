/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTagDto } from '@api/iam/tag/index.js';
import { IamGetTagsHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tags/get')
@Auth('iam.tag.get')
export class IamGetTagsController {
  constructor(private readonly handler: IamGetTagsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get tags according to query' })
  @ApiOkResponse({ description: 'The records has been found successfully.', type: [IamTagDto] })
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
