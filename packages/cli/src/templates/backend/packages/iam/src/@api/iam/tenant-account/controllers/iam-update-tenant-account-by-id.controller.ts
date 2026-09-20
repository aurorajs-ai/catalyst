/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import {
  IamTenantAccountDto,
  IamUpdateTenantAccountByIdDto,
} from '@api/iam/tenant-account/index.js';
import { IamUpdateTenantAccountByIdHandler } from '@app/iam/tenant-account/index.js';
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

@ApiTags('[iam] tenant-account')
@Controller('iam/tenant-account/update')
@Auth('iam.tenantAccount.update')
export class IamUpdateTenantAccountByIdController {
  constructor(private readonly handler: IamUpdateTenantAccountByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tenant-account by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: IamTenantAccountDto,
  })
  async main(
    @Body() payload: IamUpdateTenantAccountByIdDto,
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
