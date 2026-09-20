/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamTenantDto, IamUpdateTenantsDto } from '@api/iam/tenant/index.js';
import { IamUpdateTenantsHandler } from '@app/iam/tenant/index.js';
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

@ApiTags('[iam] tenant')
@Controller('iam/tenants/update')
@Auth('iam.tenant.update')
export class IamUpdateTenantsController {
  constructor(private readonly handler: IamUpdateTenantsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tenants' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: IamTenantDto })
  async main(
    @Body('payload') payload: IamUpdateTenantsDto,
    @CurrentAccount() currentAccount: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, currentAccount, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
