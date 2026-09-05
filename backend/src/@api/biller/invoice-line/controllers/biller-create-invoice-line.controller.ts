/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice-line.aurora.yaml
 */
import { BillerCreateInvoiceLineDto, BillerInvoiceLineDto } from '@api/biller/invoice-line';
import { BillerCreateInvoiceLineHandler } from '@app/biller/invoice-line';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[biller] invoice-line')
@Controller('biller/invoice-line/create')
@Auth('biller.invoiceLine.create')
export class BillerCreateInvoiceLineController {
  constructor(private readonly handler: BillerCreateInvoiceLineHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create invoice-line' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BillerInvoiceLineDto,
  })
  async main(@Body() payload: BillerCreateInvoiceLineDto, @Timezone() timezone?: string) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
