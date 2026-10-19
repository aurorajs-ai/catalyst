import { UnrecoverableError } from 'bullmq';

/**
 * A step 2 failure a retry cannot fix (a refusal, a cut-off answer, a missing model, an unreadable
 * media type). It extends BullMQ's `UnrecoverableError`, so the job fails at once and the invoice
 * goes to review instead of burning its attempts.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-028
 */
export class BusinessPartnerPortalExtractionStepTwoUnrecoverableError extends UnrecoverableError {}
