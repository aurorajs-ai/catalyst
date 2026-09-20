/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreateTenantAccountDto, IamTenantAccountDto } from '@api/iam/tenant-account/index.js';
import { IamCreateTenantsAccountsHandler } from '@app/iam/tenant-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant-account')
@Controller('iam/tenants-accounts/create')
@Auth('iam.tenantAccount.create')
export class IamCreateTenantsAccountsController {
  constructor(private readonly handler: IamCreateTenantsAccountsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tenants-accounts in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [IamTenantAccountDto],
  })
  @ApiBody({ type: [IamCreateTenantAccountDto] })
  async main(
    @Body() payload: IamCreateTenantAccountDto[],
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, currentAccount, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
