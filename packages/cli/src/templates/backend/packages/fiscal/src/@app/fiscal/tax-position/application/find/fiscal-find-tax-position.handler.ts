/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalFindTaxPositionService } from '@app/fiscal/tax-position/application/find/fiscal-find-tax-position.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxPositionHandler {
  constructor(private readonly findService: FiscalFindTaxPositionService) {}

  @Format(FiscalTaxPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition> {
    const taxPosition = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!taxPosition) {
      throw new NotFoundException(`FiscalTaxPosition not found`);
    }

    return taxPosition;
  }
}
