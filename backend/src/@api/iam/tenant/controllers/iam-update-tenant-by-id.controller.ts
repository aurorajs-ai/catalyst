/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamTenantDto, IamUpdateTenantByIdDto } from '@api/iam/tenant/index.js';
import { IamUpdateTenantByIdHandler } from '@app/iam/tenant/index.js';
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
@Controller('iam/tenant/update')
@Auth('iam.tenant.update')
export class IamUpdateTenantByIdController {
  constructor(private readonly handler: IamUpdateTenantByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tenant by id' })
  @ApiOkResponse({ description: 'The record has been successfully updated.', type: IamTenantDto })
  async main(
    @Body() payload: IamUpdateTenantByIdDto,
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
