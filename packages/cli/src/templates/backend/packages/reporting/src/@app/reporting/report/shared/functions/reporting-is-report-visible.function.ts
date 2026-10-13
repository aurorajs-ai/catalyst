/**
 * The report row-visibility rule (design D2): a report is visible to an account
 * when BOTH hold:
 *   - tenant scope: `report.tenantId` is null (global) OR is one of `account.dTenants`.
 *   - ownership: `report.isSystem` is true (visible to any account with the
 *     reporting permission) OR `report.accountId` equals `account.id`.
 *
 * The SAME rule gates both the catalog listing and execute-by-id (a report
 * absent from the caller's catalog cannot be executed) — extracted here so
 * neither handler re-derives it.
 */
export interface ReportVisibilityAccount {
  id: string;
  dTenants: string[];
}

export interface ReportVisibilityRow {
  tenantId?: string | null;
  isSystem: boolean;
  accountId?: string | null;
}

export function reportingIsReportVisible(
  report: ReportVisibilityRow,
  account: ReportVisibilityAccount,
): boolean {
  const tenantOk = report.tenantId == null || account.dTenants.includes(report.tenantId);
  const ownershipOk = report.isSystem === true || report.accountId === account.id;

  return tenantOk && ownershipOk;
}
