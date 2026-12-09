/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamMeAvatarAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/me-avatar')
@Auth()
export class IamMeAvatarAccountController {
  constructor(private readonly handler: IamMeAvatarAccountHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get the photo of the authenticated account as a data URI' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: String,
  })
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<string | null> {
    return await this.handler.main(currentAccount);
  }
}
