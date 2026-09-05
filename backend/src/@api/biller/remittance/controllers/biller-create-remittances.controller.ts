/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceDto, BillerRemittanceDto } from '@api/biller/remittance';
import { BillerCreateRemittancesHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittances/create')
@Auth('biller.remittance.create')
export class BillerCreateRemittancesController {
  constructor(private readonly handler: BillerCreateRemittancesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create remittances in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerRemittanceDto],
  })
  @ApiBody({ type: [BillerCreateRemittanceDto] })
  async main(
    @Body() payload: BillerCreateRemittanceDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
