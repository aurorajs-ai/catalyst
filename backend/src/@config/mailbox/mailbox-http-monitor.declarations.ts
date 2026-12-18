import type { HttpMonitorDeclaration } from '@aurora/modules/index.js';

// The declarations live here, the composition point, so the scaffold adapters stay free of them.

/** The Google token request goes out as a signed assertion; only metadata is kept, never a body. */
export const GOOGLE_HTTP_MONITOR_DECLARATION: HttpMonitorDeclaration = {
  system: 'google',
  level: 'METADATA',
};

/**
 * Microsoft Graph traffic is stored with the OAuth secrets masked by key name, so no read of the
 * communication log returns a mailbox secret.
 *
 * @rule BR-TOOLS-MAILBOX-001
 */
export const MICROSOFT_GRAPH_HTTP_MONITOR_DECLARATION: HttpMonitorDeclaration = {
  system: 'microsoft-graph',
  level: 'PAYLOAD',
  maskedBodyFields: ['client_secret', 'access_token', 'refresh_token'],
};
