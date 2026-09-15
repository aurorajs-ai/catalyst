/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto, BillerUpdateBillingCycleByIdDto } from '@api/biller/billing-cycle';
import { BillerUpdateBillingCycleByIdHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycle/update')
@Auth('biller.billingCycle.update')
export class BillerUpdateBillingCycleByIdController {
  constructor(private readonly handler: BillerUpdateBillingCycleByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-cycle by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingCycleDto,
  })
  async main(
    @Body() payload: BillerUpdateBillingCycleByIdDto,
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
