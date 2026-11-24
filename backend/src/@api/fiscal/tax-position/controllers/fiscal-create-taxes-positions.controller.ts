/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import {
  FiscalCreateTaxPositionDto,
  FiscalTaxPositionDto,
} from '@api/fiscal/tax-position/index.js';
import { FiscalCreateTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/taxes-positions/create')
@Auth('fiscal.taxPosition.create')
export class FiscalCreateTaxesPositionsController {
  constructor(private readonly handler: FiscalCreateTaxesPositionsHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create taxes-positions in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [FiscalTaxPositionDto],
  })
  @ApiBody({ type: [FiscalCreateTaxPositionDto] })
  async main(
    @Body() payload: FiscalCreateTaxPositionDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
