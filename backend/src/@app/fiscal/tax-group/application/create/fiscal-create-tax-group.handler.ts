/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalCreateTaxGroupInput, FiscalTaxGroup } from '@api/graphql.js';
import { FiscalCreateTaxGroupService } from '@app/fiscal/tax-group/application/create/fiscal-create-tax-group.service.js';
import { FiscalFindTaxGroupByIdService } from '@app/fiscal/tax-group/application/find/fiscal-find-tax-group-by-id.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalCreateTaxGroupHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: FiscalCreateTaxGroupService,
    private readonly findByIdService: FiscalFindTaxGroupByIdService,
  ) {}

  @EmitEvent('fiscal.taxGroup.created')
  @ApplySchema({ schema: FiscalTaxGroupFieldSchema, operation: 'create' })
  async main(
    payload: FiscalCreateTaxGroupInput,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
