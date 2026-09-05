/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-error.aurora.yaml
 */
import {
  BillerBillingRunErrorDto,
  BillerCreateBillingRunErrorDto,
} from '@api/biller/billing-run-error';
import { BillerCreateBillingRunErrorHandler } from '@app/biller/billing-run-error';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-error')
@Controller('biller/billing-run-error/create')
@Auth('biller.billingRunError.create')
export class BillerCreateBillingRunErrorController {
  constructor(private readonly handler: BillerCreateBillingRunErrorHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-run-error' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingRunErrorDto,
  })
  async main(@Body() payload: BillerCreateBillingRunErrorDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
