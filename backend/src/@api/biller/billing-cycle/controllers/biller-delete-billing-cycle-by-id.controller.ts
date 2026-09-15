/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-cycle.aurora.yaml
 */
import { BillerBillingCycleDto } from '@api/biller/billing-cycle';
import { BillerDeleteBillingCycleByIdHandler } from '@app/biller/billing-cycle';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-cycle')
@Controller('biller/billing-cycle/delete')
@Auth('biller.billingCycle.delete')
export class BillerDeleteBillingCycleByIdController {
  constructor(private readonly handler: BillerDeleteBillingCycleByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete billing-cycle by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerBillingCycleDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
