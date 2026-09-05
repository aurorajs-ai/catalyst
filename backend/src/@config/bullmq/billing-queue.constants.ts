export const BILLING_SYNC_QUEUE = 'billing-sync';
export const BILLING_CYCLE_QUEUE = 'billing-cycle';
export const BILLING_CUSTOMER_QUEUE = 'billing-customer';
export const BILLING_INVOICE_QUEUE = 'billing-invoice';
export const BILLING_PDF_QUEUE = 'billing-pdf';
export const BILLING_REMITTANCE_QUEUE = 'billing-remittance';

/**
 * Shared retention policy for every billing-run queue (design D11), matching the
 * SAP_SYNC_QUEUE precedent (`sap-queue.constants.ts`): 1 000 completed jobs kept for 7 days,
 * 5 000 failed jobs kept for 30 days.
 */
export const BILLING_QUEUE_COMPLETED_RETENTION = { count: 1000, age: 604800 } as const;
export const BILLING_QUEUE_FAILED_RETENTION = { count: 5000, age: 2592000 } as const;
