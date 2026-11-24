/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPositionDto } from '@api/fiscal/tax-position/index.js';
import { FiscalDeleteTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/tax-position/delete')
@Auth('fiscal.taxPosition.delete')
export class FiscalDeleteTaxPositionByIdController {
  constructor(private readonly handler: FiscalDeleteTaxPositionByIdHandler) {}

  @Delete(':taxId/:positionId')
  @ApiOperation({ summary: 'Delete tax-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: FiscalTaxPositionDto,
  })
  async main(
    @Param('taxId') taxId: string,
    @Param('positionId') positionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(taxId, positionId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
