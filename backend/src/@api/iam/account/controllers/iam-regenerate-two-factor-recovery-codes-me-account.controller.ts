/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamUpdateAccountByIdDto } from '@api/iam/account/index.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[iam] account')
@Controller('iam/account/regenerate-two-factor-recovery-codes-me')
@Auth('iam.account.update')
export class IamRegenerateTwoFactorRecoveryCodesMeAccountController {
  constructor(private readonly handler: IamRegenerateTwoFactorRecoveryCodesMeAccountHandler) {}

  @Post()
  @ApiOperation({ summary: 'regenerate-two-factor-recovery-codes-me account' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: IamUpdateAccountByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
