/**
 * Thrown by the `customer` worker when a customer's `isBillingFailureSimulated` switch is on
 * (design D15, spec "The simulated failure switch dead-letters its customer"). BullMQ's standard
 * retry/backoff applies to it exactly like any other thrown error — there is nothing special
 * about this error at the queue level, only at the point the customer worker decides to throw.
 */
export class BillerSimulatedFailureError extends Error {
  constructor(customerId: string) {
    super(`BillerSimulatedFailureError: customer "${customerId}" has billing failure simulated`);
    this.name = 'BillerSimulatedFailureError';
  }
}
