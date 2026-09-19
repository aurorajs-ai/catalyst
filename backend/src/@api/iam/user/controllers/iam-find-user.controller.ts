/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { IamUserDto } from '@api/iam/user/index.js';
import { IamFindUserHandler } from '@app/iam/user/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] user')
@Controller('iam/user/find')
@Auth('iam.user.get')
export class IamFindUserController {
  constructor(private readonly handler: IamFindUserHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find user according to query' })
  @ApiOkResponse({ description: 'The record has been successfully created.', type: IamUserDto })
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
