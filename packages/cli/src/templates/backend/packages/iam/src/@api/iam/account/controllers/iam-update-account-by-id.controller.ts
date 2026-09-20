/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamAccountDto, IamUpdateAccountByIdDto } from '@api/iam/account/index.js';
import { IamUpdateAccountByIdHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/update')
@Auth('iam.account.update')
export class IamUpdateAccountByIdController {
  constructor(private readonly handler: IamUpdateAccountByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update account by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: IamAccountDto })
  async main(
    @Body() payload: IamUpdateAccountByIdDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
