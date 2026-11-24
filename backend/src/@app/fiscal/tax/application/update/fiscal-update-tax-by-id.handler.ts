/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax, FiscalUpdateTaxByIdInput } from '@api/graphql.js';
import { FiscalFindTaxByIdService } from '@app/fiscal/tax/application/find/fiscal-find-tax-by-id.service.js';
import { FiscalUpdateTaxByIdService } from '@app/fiscal/tax/application/update/fiscal-update-tax-by-id.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class FiscalUpdateTaxByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: FiscalUpdateTaxByIdService,
    private readonly findByIdService: FiscalFindTaxByIdService,
  ) {}

  @EmitEvent('fiscal.tax.updated')
  @ApplySchema({ schema: FiscalTaxFieldSchema, operation: 'update' })
  async main(
    payload: FiscalUpdateTaxByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax> {
    const tax = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!tax) {
      throw new NotFoundException(`FiscalTax with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, tax);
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
