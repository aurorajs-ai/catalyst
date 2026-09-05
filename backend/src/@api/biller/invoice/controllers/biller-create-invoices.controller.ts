/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
import { BillerCreateInvoiceDto, BillerInvoiceDto } from '@api/biller/invoice';
import { BillerCreateInvoicesHandler } from '@app/biller/invoice';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice')
@Controller('biller/invoices/create')
@Auth('biller.invoice.create')
export class BillerCreateInvoicesController {
  constructor(private readonly handler: BillerCreateInvoicesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create invoices in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerInvoiceDto],
  })
  @ApiBody({ type: [BillerCreateInvoiceDto] })
  async main(
    @Body() payload: BillerCreateInvoiceDto[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
