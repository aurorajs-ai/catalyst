import { BillerCustomerWorker } from './biller-customer-worker';
import { BillerCycleWorker } from './biller-cycle-worker';
import { BillerInvoiceWorker } from './biller-invoice-worker';
import { BillerPdfWorker } from './biller-pdf-worker';
import { BillerRemittanceWorker } from './biller-remittance-worker';
import { BillerSyncWorker } from './biller-sync-worker';
import { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';

export { BillerSimulatedFailureError } from './biller-simulated-failure.error';
export { BillerWorkerFailureRecorderService } from './biller-worker-failure-recorder.service';
export { BillerSyncWorker } from './biller-sync-worker';
export { BillerCycleWorker } from './biller-cycle-worker';
export { BillerCustomerWorker } from './biller-customer-worker';
export { BillerInvoiceWorker } from './biller-invoice-worker';
export { BillerPdfWorker } from './biller-pdf-worker';
export { BillerRemittanceWorker } from './biller-remittance-worker';

/** Registered directly as providers in `biller.module.ts` — workers are hand-written, not part
 * of the generated Handlers/Services barrels (same convention as `SapIntegrationModule`). */
export const BillerBillingRunWorkers = [
  BillerWorkerFailureRecorderService,
  BillerSyncWorker,
  BillerCycleWorker,
  BillerCustomerWorker,
  BillerInvoiceWorker,
  BillerPdfWorker,
  BillerRemittanceWorker,
];
