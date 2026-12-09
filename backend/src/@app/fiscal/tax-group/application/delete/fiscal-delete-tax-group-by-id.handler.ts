/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalDeleteTaxGroupByIdService } from '@app/fiscal/tax-group/application/delete/fiscal-delete-tax-group-by-id.service.js';
import { FiscalFindTaxGroupByIdService } from '@app/fiscal/tax-group/application/find/fiscal-find-tax-group-by-id.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: FiscalDeleteTaxGroupByIdService,
    private readonly findByIdService: FiscalFindTaxGroupByIdService,
  ) {}

  @EmitEvent('fiscal.taxGroup.deleted')
  @Format(FiscalTaxGroupFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup> {
    const taxGroup = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`FiscalTaxGroup with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return taxGroup;
  }
}
