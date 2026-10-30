/**
 * In-process doorbell of the SAP delta pull: rows are pending for this business object. It carries
 * no data. The pull worker of `sap-integration` rings it and the consumer BC of the business object
 * listens to it, so the name lives in the seam both sides already share.
 */
export function sapPullPendingEvent(businessObjectCode: string): string {
  return `sapIntegration.sapPullRecord.pending.${businessObjectCode}`;
}
