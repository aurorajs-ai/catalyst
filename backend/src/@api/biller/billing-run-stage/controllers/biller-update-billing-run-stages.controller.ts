/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerBillingRunStageDto,
  BillerUpdateBillingRunStagesDto,
} from '@api/biller/billing-run-stage';
import { BillerUpdateBillingRunStagesHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stages/update')
@Auth('biller.billingRunStage.update')
export class BillerUpdateBillingRunStagesController {
  constructor(private readonly handler: BillerUpdateBillingRunStagesHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-run-stages' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunStageDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateBillingRunStagesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
    });
  }
}
