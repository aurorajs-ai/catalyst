/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamResetTwoFactorAccountDto } from '@api/iam/account/index.js';
import { IamResetTwoFactorAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/reset-two-factor')
@Auth('iam.account.resetTwoFactor')
export class IamResetTwoFactorAccountController {
  constructor(private readonly handler: IamResetTwoFactorAccountHandler) {}

  @Post()
  @ApiOperation({ summary: "Clear an account's two-factor authentication (administrator)" })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: IamResetTwoFactorAccountDto,
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main({ id: payload.id }, { timezone });
  }
}
