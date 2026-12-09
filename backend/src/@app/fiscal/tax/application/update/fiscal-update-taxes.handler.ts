/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax, FiscalUpdateTaxesInput } from '@api/graphql.js';
import { FiscalGetTaxesService } from '@app/fiscal/tax/application/get/fiscal-get-taxes.service.js';
import { FiscalUpdateTaxesService } from '@app/fiscal/tax/application/update/fiscal-update-taxes.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FiscalUpdateTaxesService,
    private readonly getService: FiscalGetTaxesService,
  ) {}

  @EmitEvent('fiscal.tax.updated')
  @ApplySchema({ schema: FiscalTaxFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
