// Exports the pure pieces only (functions and types). The service, the scheduler and the worker of
// this folder are imported by their leaf file for the same require-cycle reason documented in
// `../purchase-invoice-extraction/index.ts`: the service reaches the notice service, which reaches
// this BC `shared` barrel's neighbours.
export * from './business-partner-portal-legal-entity-mailbox-connection.function.js';
export * from './business-partner-portal-mailbox-attachment.function.js';
export * from './business-partner-portal-mailbox-ingestion.types.js';
