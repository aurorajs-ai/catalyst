import {
  AuditingDataChangeActorKindEnum,
  AuditingDataChangeEventEnum,
  type AuditingCreateDataChangeInput,
} from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/index.js';
import {
  REQUEST_CONTEXT_ACTOR_KIND,
  type AuditingRecord,
  type AuditingWriteOptions,
  type AuditingWriter,
  type RequestContextActorKind,
} from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** The context kinds are lowercase, the enum of the column is uppercase: no key lookup can bridge them. */
const ACTOR_KIND: Record<RequestContextActorKind, AuditingDataChangeActorKindEnum> = {
  [REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT]: AuditingDataChangeActorKindEnum.ACCOUNT,
  [REQUEST_CONTEXT_ACTOR_KIND.SYSTEM]: AuditingDataChangeActorKindEnum.SYSTEM,
  [REQUEST_CONTEXT_ACTOR_KIND.ANONYMOUS]: AuditingDataChangeActorKindEnum.ANONYMOUS,
};

/**
 * Persists the audit records the core-back agent built, on the transaction of the audited write
 * (D1/D6): the records commit or roll back with the change. It only inserts; masking and exclusion
 * already happened in the agent. `createdAt` is stamped by the repository at insert time.
 */
@Injectable()
export class AuditingDataChangeWriterAdapter implements AuditingWriter {
  constructor(private readonly repository: AuditingDrizzleDataChangeRepository) {}

  async write(records: AuditingRecord[], options: AuditingWriteOptions): Promise<void> {
    await this.repository.insert(
      records.map((record) => this.toInput(record)),
      { insertOptions: { transaction: options.transaction } },
    );
  }

  private toInput(record: AuditingRecord): AuditingCreateDataChangeInput {
    return {
      id: record.id,
      event: AuditingDataChangeEventEnum[record.event],
      modelPath: record.modelPath,
      modelName: record.modelName,
      auditableId: record.auditableId,
      oldValue: record.oldValue,
      newValue: record.newValue,
      actorKind: this.toActorKind(record.actorKind),
      actorId: record.actorId,
      impersonatedBy: record.impersonatedBy,
      tenantIds: record.tenantIds,
      correlationId: record.correlationId,
    };
  }

  private toActorKind(
    kind: RequestContextActorKind | null,
  ): AuditingDataChangeActorKindEnum | null {
    if (kind === null) return null;

    const mapped = ACTOR_KIND[kind];
    if (mapped === undefined) {
      throw new Error(`Cannot record the actor kind '${kind}': no data-change mapping`);
    }
    return mapped;
  }
}
