/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import { BillerBillingRunDto, BillerCreateBillingRunDto } from '@api/biller/billing-run';
import { BillerCreateBillingRunHandler } from '@app/biller/billing-run';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run')
@Controller('biller/billing-run/create')
@Auth('biller.billingRun.create')
export class BillerCreateBillingRunController {
  constructor(private readonly handler: BillerCreateBillingRunHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-run' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingRunDto,
  })
  async main(
    @Body() payload: BillerCreateBillingRunDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
