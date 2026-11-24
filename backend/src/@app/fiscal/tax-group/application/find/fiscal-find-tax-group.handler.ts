/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalFindTaxGroupService } from '@app/fiscal/tax-group/application/find/fiscal-find-tax-group.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxGroupHandler {
  constructor(private readonly findService: FiscalFindTaxGroupService) {}

  @Format(FiscalTaxGroupFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup> {
    const taxGroup = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`FiscalTaxGroup not found`);
    }

    return taxGroup;
  }
}
