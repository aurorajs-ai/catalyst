import { AuditingWriter } from '@aurorajs.dev/core-back';
import {
  AuditingDataChangeWriterAdapter,
  AuditingDataChangeWriterDisabledAdapter,
  parseAuditingEnabled,
} from '@bridges/auditing/data-change/adapters/index.js';
import { Logger, Provider } from '@nestjs/common';

/** Decides once, at boot, which writer every audited repository receives (D15). */
export function createAuditingWriter(adapter: AuditingDataChangeWriterAdapter): AuditingWriter {
  if (parseAuditingEnabled(process.env.AUDITING_ENABLED)) return adapter;

  new Logger('AuditingWriter').warn(
    'Data-change auditing is disabled by AUDITING_ENABLED=false: no audit record is written',
  );
  return new AuditingDataChangeWriterDisabledAdapter();
}

export const auditingDataChangeWriterBridge: Provider = {
  provide: AuditingWriter,
  useFactory: createAuditingWriter,
  inject: [AuditingDataChangeWriterAdapter],
};
