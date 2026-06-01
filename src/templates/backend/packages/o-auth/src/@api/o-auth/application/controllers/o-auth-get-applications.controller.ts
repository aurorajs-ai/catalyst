/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
import { OAuthApplicationDto } from '@api/o-auth/application';
import { OAuthGetApplicationsHandler } from '@app/o-auth/application';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] application')
@Controller('o-auth/applications/get')
@Auth('oAuth.application.get')
export class OAuthGetApplicationsController {
  constructor(private readonly handler: OAuthGetApplicationsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get applications according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [OAuthApplicationDto],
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
