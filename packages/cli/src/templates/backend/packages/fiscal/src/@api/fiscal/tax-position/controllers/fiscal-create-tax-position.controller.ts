/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import {
  FiscalCreateTaxPositionDto,
  FiscalTaxPositionDto,
} from '@api/fiscal/tax-position/index.js';
import { FiscalCreateTaxPositionHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/tax-position/create')
@Auth('fiscal.taxPosition.create')
export class FiscalCreateTaxPositionController {
  constructor(private readonly handler: FiscalCreateTaxPositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FiscalTaxPositionDto,
  })
  async main(
    @Body() payload: FiscalCreateTaxPositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
