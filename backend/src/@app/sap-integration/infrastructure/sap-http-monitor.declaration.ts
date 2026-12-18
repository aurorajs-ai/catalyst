import type { HttpMonitorDeclaration } from '@bridges/auditing/http-communication/index.js';

/** Shared by every SAP HTTP consumer; the OAuth token response is the only secret in a body. */
export const SAP_HTTP_MONITOR_DECLARATION: HttpMonitorDeclaration = {
  system: 'sap',
  level: 'PAYLOAD',
  maskedBodyFields: ['access_token'],
};
