/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto, BillerCreateBillingRunDto } from '@api/biller/billing-run';
import { BillerCreateBillingRunsHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-runs/create')
@Auth('biller.billingRun.create')
export class BillerCreateBillingRunsController {
  constructor(private readonly handler: BillerCreateBillingRunsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-runs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerBillingRunDto],
  })
  @ApiBody({ type: [BillerCreateBillingRunDto] })
  async main(
    @Body() payload: BillerCreateBillingRunDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
