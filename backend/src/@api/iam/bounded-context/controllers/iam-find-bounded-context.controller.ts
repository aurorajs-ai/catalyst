/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import { IamBoundedContextDto } from '@api/iam/bounded-context/index.js';
import { IamFindBoundedContextHandler } from '@app/iam/bounded-context/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] bounded-context')
@Controller('iam/bounded-context/find')
@Auth('iam.boundedContext.get')
export class IamFindBoundedContextController {
  constructor(private readonly handler: IamFindBoundedContextHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find bounded-context according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: IamBoundedContextDto,
  })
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
