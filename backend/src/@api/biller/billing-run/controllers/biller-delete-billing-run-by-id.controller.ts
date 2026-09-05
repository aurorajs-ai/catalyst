/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto } from '@api/biller/billing-run';
import { BillerDeleteBillingRunByIdHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/delete')
@Auth('biller.billingRun.delete')
export class BillerDeleteBillingRunByIdController {
  constructor(private readonly handler: BillerDeleteBillingRunByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete billing-run by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerBillingRunDto,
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
