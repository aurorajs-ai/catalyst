/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalCreateTaxInput, FiscalTax } from '@api/graphql.js';
import { FiscalCreateTaxService } from '@app/fiscal/tax/application/create/fiscal-create-tax.service.js';
import { FiscalFindTaxByIdService } from '@app/fiscal/tax/application/find/fiscal-find-tax-by-id.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalCreateTaxHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FiscalCreateTaxService,
    private readonly findByIdService: FiscalFindTaxByIdService,
  ) {}

  @EmitEvent('fiscal.tax.created')
  @ApplySchema({ schema: FiscalTaxFieldSchema, operation: 'create' })
  async main(payload: FiscalCreateTaxInput, handlerMeta?: HandlerMeta): Promise<FiscalTax> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
