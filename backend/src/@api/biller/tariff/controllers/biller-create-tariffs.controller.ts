/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerCreateTariffDto, BillerTariffDto } from '@api/biller/tariff';
import { BillerCreateTariffsHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariffs/create')
@Auth('biller.tariff.create')
export class BillerCreateTariffsController {
  constructor(private readonly handler: BillerCreateTariffsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tariffs in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerTariffDto],
  })
  @ApiBody({ type: [BillerCreateTariffDto] })
  async main(
    @Body() payload: BillerCreateTariffDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
