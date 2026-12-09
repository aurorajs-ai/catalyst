/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition, FiscalUpdateTaxPositionByIdInput } from '@api/graphql.js';
import { FiscalFindTaxPositionByIdService } from '@app/fiscal/tax-position/application/find/fiscal-find-tax-position-by-id.service.js';
import { FiscalUpdateTaxPositionByIdService } from '@app/fiscal/tax-position/application/update/fiscal-update-tax-position-by-id.service.js';
import { FiscalTaxPositionFieldSchema } from '@app/fiscal/tax-position/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxPositionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FiscalUpdateTaxPositionByIdService,
    private readonly findByIdService: FiscalFindTaxPositionByIdService,
  ) {}

  @EmitEvent('fiscal.taxPosition.updated')
  @ApplySchema({ schema: FiscalTaxPositionFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxPositionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxPosition> {
    const taxPosition = await this.findByIdService.main(
      payload.taxId,
      payload.positionId,
      constraint,
      handlerMeta,
    );

    if (!taxPosition) {
      throw new NotFoundException(
        `FiscalTaxPosition with taxId: ${payload.taxId}, positionId: ${payload.positionId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, taxPosition);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        taxId: payload.taxId,
        positionId: payload.positionId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.taxId,
      payload.positionId,
      constraint,
      handlerMeta,
    );
  }
}
