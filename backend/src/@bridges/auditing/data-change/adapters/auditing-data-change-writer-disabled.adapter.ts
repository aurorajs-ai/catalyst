import type { AuditingWriter } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Bound when `AUDITING_DATA_CHANGE_ENABLED=false` (D15): audited writes still run, no record is
 * stored.
 */
@Injectable()
export class AuditingDataChangeWriterDisabledAdapter implements AuditingWriter {
  async write(): Promise<void> {
    // Intentionally empty: the operator disabled data-change auditing.
  }
}
