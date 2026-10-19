/**
 * The custom-field value store rejected what step 2 wrote (a required definition left empty, a
 * value of the wrong type, an unknown key). Retrying cannot fix it, and it is not an infrastructure
 * failure: the job sends the invoice to review instead, as step 1 does. The write that raised it
 * ran in a transaction, so nothing of it was kept.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-027
 */
export class BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError extends Error {
  constructor(
    readonly reason: string,
    options: { cause: unknown },
  ) {
    super(`The custom field values step 2 wrote were rejected: ${reason}`, options);
    this.name = 'BusinessPartnerPortalExtractionStepTwoCustomValuesRejectedError';
  }
}
