/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalDeleteTaxGroupsService } from '@app/fiscal/tax-group/application/delete/fiscal-delete-tax-groups.service.js';
import { FiscalGetTaxGroupsService } from '@app/fiscal/tax-group/application/get/fiscal-get-tax-groups.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxGroupsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FiscalDeleteTaxGroupsService,
    private readonly getService: FiscalGetTaxGroupsService,
  ) {}

  @EmitEvent('fiscal.taxGroup.deleted')
  @Format(FiscalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup[]> {
    const taxGroups = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxGroups;
  }
}
