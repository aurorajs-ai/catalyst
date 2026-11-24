/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamAccountDto } from '@api/iam/account/index.js';
import { IamMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Controller, Get, HttpCode } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/me')
@Auth()
export class IamMeAccountController {
  constructor(private readonly handler: IamMeAccountHandler) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get the authenticated account' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: IamAccountDto,
  })
  main(@CurrentAccount() currentAccount: IamAccount): IamAccount {
    return this.handler.main(currentAccount);
  }
}
