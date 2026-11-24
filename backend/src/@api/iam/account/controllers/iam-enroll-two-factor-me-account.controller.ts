/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamTwoFactorEnrollmentDto } from '@api/iam/account/index.js';
import { IamEnrollTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/enroll-two-factor-me')
@Auth()
export class IamEnrollTwoFactorMeAccountController {
  constructor(private readonly handler: IamEnrollTwoFactorMeAccountHandler) {}

  @Post()
  @ApiOperation({
    summary: 'Generate a pending two-factor secret for the authenticated account',
  })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: IamTwoFactorEnrollmentDto,
  })
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<IamTwoFactorEnrollmentDto> {
    return await this.handler.main(currentAccount);
  }
}
