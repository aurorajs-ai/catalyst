/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamTwoFactorStatusDto } from '@api/iam/account/index.js';
import { IamMeTwoFactorAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/me-two-factor')
@Auth()
export class IamMeTwoFactorAccountController {
  constructor(private readonly handler: IamMeTwoFactorAccountHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get the two-factor status of the authenticated account' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: IamTwoFactorStatusDto,
  })
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<IamTwoFactorStatusDto> {
    return await this.handler.main(currentAccount);
  }
}
