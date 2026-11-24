/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalGetTaxGroupsService } from '@app/fiscal/tax-group/application/get/fiscal-get-tax-groups.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetTaxGroupsHandler {
  constructor(private readonly getService: FiscalGetTaxGroupsService) {}

  @Format(FiscalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
