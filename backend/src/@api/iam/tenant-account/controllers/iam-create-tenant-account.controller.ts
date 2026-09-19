/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreateTenantAccountDto, IamTenantAccountDto } from '@api/iam/tenant-account/index.js';
import { IamCreateTenantAccountHandler } from '@app/iam/tenant-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant-account')
@Controller('iam/tenant-account/create')
@Auth('iam.tenantAccount.create')
export class IamCreateTenantAccountController {
  constructor(private readonly handler: IamCreateTenantAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tenant-account' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: IamTenantAccountDto,
  })
  async main(
    @Body() payload: IamCreateTenantAccountDto,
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
