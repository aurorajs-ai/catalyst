/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerBillingRunStageDto,
  BillerCreateBillingRunStageDto,
} from '@api/biller/billing-run-stage';
import { BillerCreateBillingRunStageHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stage/create')
@Auth('biller.billingRunStage.create')
export class BillerCreateBillingRunStageController {
  constructor(private readonly handler: BillerCreateBillingRunStageHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-run-stage' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerBillingRunStageDto,
  })
  async main(@Body() payload: BillerCreateBillingRunStageDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
