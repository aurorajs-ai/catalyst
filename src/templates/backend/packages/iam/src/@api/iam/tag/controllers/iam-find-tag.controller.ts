/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { IamTagDto } from '@api/iam/tag';
import { IamFindTagHandler } from '@app/iam/tag';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';

@ApiTags('[iam] tag')
@Controller('iam/tag/find')
@Auth('iam.tag.get')
export class IamFindTagController {
  constructor(private readonly handler: IamFindTagHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tag according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: IamTagDto,
  })
  @ApiBody({ type: QueryStatement })
  @ApiQuery({ name: 'query', type: QueryStatement })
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
