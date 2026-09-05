/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto, BillerUpdateBillingRunByIdDto } from '@api/biller/billing-run';
import { BillerUpdateBillingRunByIdHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/update')
@Auth('biller.billingRun.update')
export class BillerUpdateBillingRunByIdController {
  constructor(private readonly handler: BillerUpdateBillingRunByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-run by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunDto,
  })
  async main(
    @Body() payload: BillerUpdateBillingRunByIdDto,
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
