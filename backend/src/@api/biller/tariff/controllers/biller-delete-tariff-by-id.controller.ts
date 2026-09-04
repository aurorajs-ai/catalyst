/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { BillerTariffDto } from '@api/biller/tariff';
import { BillerDeleteTariffByIdHandler } from '@app/biller/tariff';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] tariff')
@Controller('biller/tariff/delete')
@Auth('biller.tariff.delete')
export class BillerDeleteTariffByIdController {
  constructor(private readonly handler: BillerDeleteTariffByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete tariff by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BillerTariffDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
