/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreateTenantDto, IamTenantDto } from '@api/iam/tenant/index.js';
import { IamCreateTenantHandler } from '@app/iam/tenant/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant')
@Controller('iam/tenant/create')
@Auth('iam.tenant.create')
export class IamCreateTenantController {
  constructor(private readonly handler: IamCreateTenantHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tenant' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: IamTenantDto,
  })
  async main(
    @Body() payload: IamCreateTenantDto,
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
