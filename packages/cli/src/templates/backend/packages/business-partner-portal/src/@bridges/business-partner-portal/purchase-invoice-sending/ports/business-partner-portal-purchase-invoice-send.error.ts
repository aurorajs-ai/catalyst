import type { BusinessPartnerPortalPurchaseInvoiceSendMessage } from './business-partner-portal-purchase-invoice-send-acknowledgement.types.js';

/**
 * `TRANSPORT`: the call may succeed later, so a retry can help. `REJECTED`: the target system
 * refused the invoice, or it cannot be sent as it is, so a retry would only repeat the answer.
 * `ENQUEUE` is written by the producer when the job could not be queued; a port never raises it.
 */
export type BusinessPartnerPortalPurchaseInvoiceSendFailureKind =
  'TRANSPORT' | 'REJECTED' | 'ENQUEUE';

export interface BusinessPartnerPortalPurchaseInvoiceSendErrorOptions {
  kind: Exclude<BusinessPartnerPortalPurchaseInvoiceSendFailureKind, 'ENQUEUE'>;
  httpStatus?: number;
  messages?: BusinessPartnerPortalPurchaseInvoiceSendMessage[];
}

/**
 * The only failure a send port raises. It says whether a retry can help, and knows nothing of the
 * queue: the worker decides what to do with `isRetryable`. The message and `messages` are written to
 * the trace, so an adapter never puts a credential, a token or a header in them.
 */
export class BusinessPartnerPortalPurchaseInvoiceSendError extends Error {
  readonly kind: BusinessPartnerPortalPurchaseInvoiceSendErrorOptions['kind'];
  readonly httpStatus?: number;
  readonly messages: BusinessPartnerPortalPurchaseInvoiceSendMessage[];

  constructor(
    message: string,
    { kind, httpStatus, messages }: BusinessPartnerPortalPurchaseInvoiceSendErrorOptions,
  ) {
    super(message);
    this.name = 'BusinessPartnerPortalPurchaseInvoiceSendError';
    this.kind = kind;
    this.httpStatus = httpStatus;
    this.messages = messages ?? [];
  }

  get isRetryable(): boolean {
    return this.kind === 'TRANSPORT';
  }
}
