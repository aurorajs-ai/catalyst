/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
import { BillerCreateRemittanceDto, BillerRemittanceDto } from '@api/biller/remittance';
import { BillerCreateRemittanceHandler } from '@app/biller/remittance';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] remittance')
@Controller('biller/remittance/create')
@Auth('biller.remittance.create')
export class BillerCreateRemittanceController {
  constructor(private readonly handler: BillerCreateRemittanceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create remittance' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerRemittanceDto,
  })
  async main(
    @Body() payload: BillerCreateRemittanceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
