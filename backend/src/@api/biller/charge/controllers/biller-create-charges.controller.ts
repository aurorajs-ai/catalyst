/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { BillerChargeDto, BillerCreateChargeDto } from '@api/biller/charge';
import { BillerCreateChargesHandler } from '@app/biller/charge';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] charge')
@Controller('biller/charges/create')
@Auth('biller.charge.create')
export class BillerCreateChargesController {
  constructor(private readonly handler: BillerCreateChargesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create charges in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerChargeDto],
  })
  @ApiBody({ type: [BillerCreateChargeDto] })
  async main(
    @Body() payload: BillerCreateChargeDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
