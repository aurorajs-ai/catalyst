/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamCountUserHandler } from '@app/iam/user/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] user')
@Controller('iam/user/count')
@Auth('iam.user.get')
export class IamCountUserController {
  constructor(private readonly handler: IamCountUserHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Count users according to query' })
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
