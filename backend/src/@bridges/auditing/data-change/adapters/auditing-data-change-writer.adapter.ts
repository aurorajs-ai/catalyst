import {
  AuditingDataChangeActorKindEnum,
  AuditingDataChangeEventEnum,
  type AuditingCreateDataChangeInput,
} from '@api/graphql.js';
import { AuditingDrizzleDataChangeRepository } from '@app/auditing/data-change/index.js';
import type { AuditingRecord, AuditingWriteOptions, AuditingWriter } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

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
      actorKind: record.actorKind ? AuditingDataChangeActorKindEnum[record.actorKind] : null,
      actorId: record.actorId,
      impersonatedBy: record.impersonatedBy,
      tenantIds: record.tenantIds,
      correlationId: record.correlationId,
    };
  }
}
