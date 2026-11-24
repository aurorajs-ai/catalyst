/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalFindTaxGroupByIdService } from '@app/fiscal/tax-group/application/find/fiscal-find-tax-group-by-id.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxGroupByIdHandler {
  constructor(private readonly findByIdService: FiscalFindTaxGroupByIdService) {}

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

    return taxGroup;
  }
}
