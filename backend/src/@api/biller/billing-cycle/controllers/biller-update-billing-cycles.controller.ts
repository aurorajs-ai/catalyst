/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto, BillerUpdateBillingCyclesDto } from '@api/biller/billing-cycle';
import { BillerUpdateBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycles/update')
@Auth('biller.billingCycle.update')
export class BillerUpdateBillingCyclesController {
  constructor(private readonly handler: BillerUpdateBillingCyclesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-cycles' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingCycleDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateBillingCyclesDto,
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
