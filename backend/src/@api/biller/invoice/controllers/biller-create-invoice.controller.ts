/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceDto, BillerInvoiceDto } from '@api/biller/invoice';
import { BillerCreateInvoiceHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoice/create')
@Auth('biller.invoice.create')
export class BillerCreateInvoiceController {
  constructor(private readonly handler: BillerCreateInvoiceHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create invoice' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerInvoiceDto,
  })
  async main(
    @Body() payload: BillerCreateInvoiceDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
