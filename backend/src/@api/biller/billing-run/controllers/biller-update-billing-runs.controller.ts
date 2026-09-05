/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto, BillerUpdateBillingRunsDto } from '@api/biller/billing-run';
import { BillerUpdateBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-runs/update')
@Auth('biller.billingRun.update')
export class BillerUpdateBillingRunsController {
  constructor(private readonly handler: BillerUpdateBillingRunsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-runs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateBillingRunsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
