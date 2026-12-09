/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalCreateTaxDto, FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { FiscalCreateTaxHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax')
@Controller('fiscal/tax/create')
@Auth('fiscal.tax.create')
export class FiscalCreateTaxController {
  constructor(private readonly handler: FiscalCreateTaxHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FiscalTaxDto,
  })
  async main(
    @Body() payload: FiscalCreateTaxDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
