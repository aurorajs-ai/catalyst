/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto, BillerUpdateTariffByIdDto } from '@api/biller/tariff';
import { BillerUpdateTariffByIdHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariff/update')
@Auth('biller.tariff.update')
export class BillerUpdateTariffByIdController {
  constructor(private readonly handler: BillerUpdateTariffByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tariff by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerTariffDto,
  })
  async main(
    @Body() payload: BillerUpdateTariffByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
