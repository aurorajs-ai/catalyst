import type { HttpMonitorDeclaration } from '@bridges/auditing/http-communication/index.js';

/** Shared by every lacrem HTTP consumer; the SAP UAA token response is the only secret in a body. */
export const LACREM_HTTP_MONITOR_DECLARATION: HttpMonitorDeclaration = {
  system: 'lacrem',
  level: 'PAYLOAD',
  maskedBodyFields: ['access_token'],
};
