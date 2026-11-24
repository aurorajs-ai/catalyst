/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/application/get/fiscal-get-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalGetTaxesPositionsHandler {
  constructor(private readonly getService: FiscalGetTaxesPositionsService) {}

  @Format(FiscalTaxPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
