/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamChangePasswordMeAccountDto } from '@api/iam/account/index.js';
import { IamChangePasswordMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/change-password-me')
@Auth()
export class IamChangePasswordMeAccountController {
  constructor(private readonly handler: IamChangePasswordMeAccountHandler) {}

  @Post()
  @ApiOperation({
    summary: 'Change the password of the authenticated account and end all its sessions',
  })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: IamChangePasswordMeAccountDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    // Only the two password fields are forwarded: any other key of the body (an `id`, say) is
    // dropped here and can never select the target.
    return await this.handler.main(
      { currentPassword: payload.currentPassword, newPassword: payload.newPassword },
      currentAccount,
      { timezone, repositoryOptions: { auditing } },
    );
  }
}
