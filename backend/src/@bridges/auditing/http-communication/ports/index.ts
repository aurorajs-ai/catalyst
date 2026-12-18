// Re-exported so bounded-context consumers import the contract from their bridge, never from
// `@aurora/modules` (HR-BARRELS-002). Scaffold code imports it from `@aurora/modules`.
export {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
  type HttpMonitorDeclaration,
  type HttpMonitorLevel,
} from '@aurora/modules/http-monitor/index.js';
