/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamCreatePermissionDto, IamPermissionDto } from '@api/iam/permission/index.js';
import { IamCreatePermissionHandler } from '@app/iam/permission/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] permission')
@Controller('iam/permission/create')
@Auth('iam.permission.create')
export class IamCreatePermissionController {
  constructor(private readonly handler: IamCreatePermissionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create permission' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: IamPermissionDto,
  })
  async main(
    @Body() payload: IamCreatePermissionDto,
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
