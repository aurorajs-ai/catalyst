/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDeleteTaxesPositionsService } from '@app/fiscal/tax-position/application/delete/fiscal-delete-taxes-positions.service.js';
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/application/get/fiscal-get-taxes-positions.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalDeleteTaxesPositionsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: FiscalDeleteTaxesPositionsService,
    private readonly getService: FiscalGetTaxesPositionsService,
  ) {}

  @EmitEvent('fiscal.taxPosition.deleted')
  @Format(FiscalTaxPositionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const taxesPositions = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return taxesPositions;
  }
}
