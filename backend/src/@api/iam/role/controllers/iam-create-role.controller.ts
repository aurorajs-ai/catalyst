/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreateRoleDto, IamRoleDto } from '@api/iam/role/index.js';
import { IamCreateRoleHandler } from '@app/iam/role/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] role')
@Controller('iam/role/create')
@Auth('iam.role.create')
export class IamCreateRoleController {
  constructor(private readonly handler: IamCreateRoleHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create role' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: IamRoleDto,
  })
  async main(
    @Body() payload: IamCreateRoleDto,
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
