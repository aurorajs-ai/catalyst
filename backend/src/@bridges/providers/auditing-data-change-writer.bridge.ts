import { AuditingWriter } from '@aurorajs.dev/core-back';
import {
  AuditingDataChangeWriterAdapter,
  AuditingDataChangeWriterDisabledAdapter,
  parseAuditingDataChangeEnabled,
} from '@bridges/auditing/data-change/adapters/index.js';
import { Logger, Provider } from '@nestjs/common';

/**
 * Decides once, at boot, which writer every audited repository receives (D15).
 *
 * @rule BR-AUDITING-DATA-CHANGE-005
 */
export function createAuditingWriter(adapter: AuditingDataChangeWriterAdapter): AuditingWriter {
  if (parseAuditingDataChangeEnabled(process.env.AUDITING_DATA_CHANGE_ENABLED)) return adapter;

  new Logger('AuditingWriter').warn(
    'Data-change auditing is disabled by AUDITING_DATA_CHANGE_ENABLED=false: no audit record is written',
  );
  return new AuditingDataChangeWriterDisabledAdapter();
}

export const auditingDataChangeWriterBridge: Provider = {
  provide: AuditingWriter,
  useFactory: createAuditingWriter,
  inject: [AuditingDataChangeWriterAdapter],
};
