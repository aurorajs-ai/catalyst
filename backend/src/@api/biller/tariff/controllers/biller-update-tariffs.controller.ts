/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto, BillerUpdateTariffsDto } from '@api/biller/tariff';
import { BillerUpdateTariffsHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariffs/update')
@Auth('biller.tariff.update')
export class BillerUpdateTariffsController {
  constructor(private readonly handler: BillerUpdateTariffsHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update tariffs' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BillerTariffDto,
  })
  async main(
    @Body('payload') payload: BillerUpdateTariffsDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
