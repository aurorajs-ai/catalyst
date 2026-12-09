/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup, FiscalUpdateTaxGroupsInput } from '@api/graphql.js';
import { FiscalGetTaxGroupsService } from '@app/fiscal/tax-group/application/get/fiscal-get-tax-groups.service.js';
import { FiscalUpdateTaxGroupsService } from '@app/fiscal/tax-group/application/update/fiscal-update-tax-groups.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: FiscalUpdateTaxGroupsService,
    private readonly getService: FiscalGetTaxGroupsService,
  ) {}

  @EmitEvent('fiscal.taxGroup.updated')
  @ApplySchema({ schema: FiscalTaxGroupFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxGroupsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
