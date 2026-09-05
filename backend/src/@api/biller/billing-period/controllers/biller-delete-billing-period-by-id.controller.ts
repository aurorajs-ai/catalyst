/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
import { BillerBillingPeriodDto } from '@api/biller/billing-period';
import { BillerDeleteBillingPeriodByIdHandler } from '@app/biller/billing-period';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-period')
@Controller('biller/billing-period/delete')
@Auth('biller.billingPeriod.delete')
export class BillerDeleteBillingPeriodByIdController {
  constructor(private readonly handler: BillerDeleteBillingPeriodByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete billing-period by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerBillingPeriodDto,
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
