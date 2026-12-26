import { AUDITING_HTTP_MONITOR, type HttpMonitor } from '@aurora/modules/index.js';
import {
  AuditingHttpMonitorAdapter,
  AuditingHttpMonitorDisabledAdapter,
  parseAuditingHttpCommunicationEnabled,
} from '@bridges/auditing/http-communication/adapters/index.js';
import { Logger, Provider } from '@nestjs/common';

/**
 * Decides once, at boot, which monitor every consumer of `AUDITING_HTTP_MONITOR` receives (D10).
 *
 * @rule BR-AUDITING-HTTP-COMMUNICATION-005
 */
export function createAuditingHttpMonitor(adapter: AuditingHttpMonitorAdapter): HttpMonitor {
  if (parseAuditingHttpCommunicationEnabled(process.env.AUDITING_HTTP_COMMUNICATION_ENABLED))
    return adapter;

  new Logger('AuditingHttpMonitor').warn(
    'HTTP monitoring is disabled by AUDITING_HTTP_COMMUNICATION_ENABLED=false: no communication record is written',
  );
  return new AuditingHttpMonitorDisabledAdapter();
}

export const auditingHttpMonitorBridge: Provider = {
  provide: AUDITING_HTTP_MONITOR,
  useFactory: createAuditingHttpMonitor,
  inject: [AuditingHttpMonitorAdapter],
};
