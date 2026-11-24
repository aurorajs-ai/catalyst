/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup, FiscalUpdateTaxGroupByIdInput } from '@api/graphql.js';
import { FiscalFindTaxGroupByIdService } from '@app/fiscal/tax-group/application/find/fiscal-find-tax-group-by-id.service.js';
import { FiscalUpdateTaxGroupByIdService } from '@app/fiscal/tax-group/application/update/fiscal-update-tax-group-by-id.service.js';
import { FiscalTaxGroupFieldSchema } from '@app/fiscal/tax-group/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxGroupByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FiscalUpdateTaxGroupByIdService,
    private readonly findByIdService: FiscalFindTaxGroupByIdService,
  ) {}

  @EmitEvent('fiscal.taxGroup.updated')
  @ApplySchema({ schema: FiscalTaxGroupFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxGroupByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTaxGroup> {
    const taxGroup = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!taxGroup) {
      throw new NotFoundException(`FiscalTaxGroup with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, taxGroup);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
