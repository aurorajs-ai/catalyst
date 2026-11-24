/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax } from '@api/graphql.js';
import { FiscalDeleteTaxByIdService } from '@app/fiscal/tax/application/delete/fiscal-delete-tax-by-id.service.js';
import { FiscalFindTaxByIdService } from '@app/fiscal/tax/application/find/fiscal-find-tax-by-id.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FiscalDeleteTaxByIdService,
    private readonly findByIdService: FiscalFindTaxByIdService,
  ) {}

  @EmitEvent('fiscal.tax.deleted')
  @Format(FiscalTaxFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax> {
    const tax = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!tax) {
      throw new NotFoundException(`FiscalTax with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return tax;
  }
}
