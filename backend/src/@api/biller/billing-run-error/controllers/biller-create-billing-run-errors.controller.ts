/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  BillerBillingRunErrorDto,
  BillerCreateBillingRunErrorDto,
} from '@api/biller/billing-run-error';
import { BillerCreateBillingRunErrorsHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-errors/create')
@Auth('biller.billingRunError.create')
export class BillerCreateBillingRunErrorsController {
  constructor(private readonly handler: BillerCreateBillingRunErrorsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-run-errors in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerBillingRunErrorDto],
  })
  @ApiBody({ type: [BillerCreateBillingRunErrorDto] })
  async main(@Body() payload: BillerCreateBillingRunErrorDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
