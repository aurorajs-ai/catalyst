/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerDeleteBillingCyclesHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycles/delete')
@Auth('biller.billingCycle.delete')
export class BillerDeleteBillingCyclesController {
  constructor(private readonly handler: BillerDeleteBillingCyclesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete billing-cycles in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerBillingCycleDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
