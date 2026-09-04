/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto } from '@api/biller/tariff';
import { BillerDeleteTariffsHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariffs/delete')
@Auth('biller.tariff.delete')
export class BillerDeleteTariffsController {
  constructor(private readonly handler: BillerDeleteTariffsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete tariffs in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BillerTariffDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
