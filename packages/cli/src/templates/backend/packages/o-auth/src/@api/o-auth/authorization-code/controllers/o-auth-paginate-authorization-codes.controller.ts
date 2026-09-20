/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthPaginateAuthorizationCodesHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[o-auth] authorization-code')
@Controller('o-auth/authorization-codes/paginate')
@Auth('oAuth.authorizationCode.get')
export class OAuthPaginateAuthorizationCodesController {
  constructor(private readonly handler: OAuthPaginateAuthorizationCodesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate authorization-codes' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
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
