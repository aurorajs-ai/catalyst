/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax } from '@api/graphql.js';
import { FiscalDeleteTaxesService } from '@app/fiscal/tax/application/delete/fiscal-delete-taxes.service.js';
import { FiscalGetTaxesService } from '@app/fiscal/tax/application/get/fiscal-get-taxes.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FiscalDeleteTaxesService,
    private readonly getService: FiscalGetTaxesService,
  ) {}

  @EmitEvent('fiscal.tax.deleted')
  @Format(FiscalTaxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax[]> {
    const taxes = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxes;
  }
}
