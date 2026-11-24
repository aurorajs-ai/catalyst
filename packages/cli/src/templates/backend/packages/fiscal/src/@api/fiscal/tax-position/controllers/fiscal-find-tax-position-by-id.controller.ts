/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPositionDto } from '@api/fiscal/tax-position/index.js';
import { FiscalFindTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/tax-position/find')
@Auth('fiscal.taxPosition.get')
export class FiscalFindTaxPositionByIdController {
  constructor(private readonly handler: FiscalFindTaxPositionByIdHandler) {}

  @Post(':taxId/:positionId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tax-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: FiscalTaxPositionDto,
  })
  async main(
    @Param('taxId') taxId: string,
    @Param('positionId') positionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(taxId, positionId, constraint, {
      timezone,
    });
  }
}
