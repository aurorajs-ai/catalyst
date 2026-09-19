/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreateTenantDto, IamTenantDto } from '@api/iam/tenant/index.js';
import { IamCreateTenantsHandler } from '@app/iam/tenant/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] tenant')
@Controller('iam/tenants/create')
@Auth('iam.tenant.create')
export class IamCreateTenantsController {
  constructor(private readonly handler: IamCreateTenantsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tenants in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [IamTenantDto],
  })
  @ApiBody({ type: [IamCreateTenantDto] })
  async main(
    @Body() payload: IamCreateTenantDto[],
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
