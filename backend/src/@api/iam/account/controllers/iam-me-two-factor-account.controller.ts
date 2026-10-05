/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamMeTwoFactorAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/me-two-factor')
@Auth('iam.account.get')
export class IamMeTwoFactorAccountController {
  constructor(private readonly handler: IamMeTwoFactorAccountHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'me-two-factor account' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: IamAccountDto,
  })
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
