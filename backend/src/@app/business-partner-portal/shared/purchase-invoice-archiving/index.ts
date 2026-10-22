// The empty adapter only: the listener, the producer and the worker are imported by leaf path by the
// module that registers them (they reach the invoice services, which the barrels must not pull in).
export * from './business-partner-portal-purchase-invoice-archiver-empty.service.js';
