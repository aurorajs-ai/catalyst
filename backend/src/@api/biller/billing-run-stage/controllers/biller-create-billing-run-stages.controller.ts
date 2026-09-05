/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerBillingRunStageDto,
  BillerCreateBillingRunStageDto,
} from '@api/biller/billing-run-stage';
import { BillerCreateBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stages/create')
@Auth('biller.billingRunStage.create')
export class BillerCreateBillingRunStagesController {
  constructor(private readonly handler: BillerCreateBillingRunStagesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create billing-run-stages in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerBillingRunStageDto],
  })
  @ApiBody({ type: [BillerCreateBillingRunStageDto] })
  async main(@Body() payload: BillerCreateBillingRunStageDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
