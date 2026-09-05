/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineDto, BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerCreateInvoiceLinesHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-lines/create')
@Auth('biller.invoiceLine.create')
export class BillerCreateInvoiceLinesController {
  constructor(private readonly handler: BillerCreateInvoiceLinesHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create invoice-lines in batch' })
  @ApiCreatedResponse({
    description: 'The records has been created successfully.',
    type: [BillerInvoiceLineDto],
  })
  @ApiBody({ type: [BillerCreateInvoiceLineDto] })
  async main(@Body() payload: BillerCreateInvoiceLineDto[], @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
