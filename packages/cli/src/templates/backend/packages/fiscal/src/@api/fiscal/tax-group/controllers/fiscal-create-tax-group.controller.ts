/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalCreateTaxGroupDto, FiscalTaxGroupDto } from '@api/fiscal/tax-group/index.js';
import { FiscalCreateTaxGroupHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-group')
@Controller('fiscal/tax-group/create')
@Auth('fiscal.taxGroup.create')
export class FiscalCreateTaxGroupController {
  constructor(private readonly handler: FiscalCreateTaxGroupHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create tax-group' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: FiscalTaxGroupDto,
  })
  async main(
    @Body() payload: FiscalCreateTaxGroupDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
