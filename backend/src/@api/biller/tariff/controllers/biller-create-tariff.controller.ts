/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffDto, BillerTariffDto } from '@api/biller/tariff';
import { BillerCreateTariffHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariff/create')
@Auth('biller.tariff.create')
export class BillerCreateTariffController {
  constructor(private readonly handler: BillerCreateTariffHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tariff' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerTariffDto,
  })
  async main(
    @Body() payload: BillerCreateTariffDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
