/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerBillingRunStageDto,
  BillerUpdateBillingRunStageByIdDto,
} from '@api/biller/billing-run-stage';
import { BillerUpdateBillingRunStageByIdHandler } from '@app/biller/billing-run-stage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] billing-run-stage')
@Controller('biller/billing-run-stage/update')
@Auth('biller.billingRunStage.update')
export class BillerUpdateBillingRunStageByIdController {
  constructor(private readonly handler: BillerUpdateBillingRunStageByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update billing-run-stage by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerBillingRunStageDto,
  })
  async main(
    @Body() payload: BillerUpdateBillingRunStageByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
