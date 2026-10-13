import { reportingIsReportVisible } from './reporting-is-report-visible.function.js';

describe('reportingIsReportVisible', () => {
  it('a global system row (tenantId: null) is visible to any account', () => {
    const report = { tenantId: null, isSystem: true, accountId: null };
    const account = { id: 'account-1', dTenants: ['tenant-A'] };

    expect(reportingIsReportVisible(report, account)).toBe(true);
  });

  it('a tenant-scoped row is visible to an account within that tenant', () => {
    const report = { tenantId: 'tenant-A', isSystem: true, accountId: null };
    const account = { id: 'account-1', dTenants: ['tenant-A'] };

    expect(reportingIsReportVisible(report, account)).toBe(true);
  });

  it('a tenant-scoped row is hidden from an account outside that tenant', () => {
    const report = { tenantId: 'tenant-A', isSystem: true, accountId: null };
    const account = { id: 'account-1', dTenants: ['tenant-B'] };

    expect(reportingIsReportVisible(report, account)).toBe(false);
  });

  it('a system row is visible to any account regardless of accountId', () => {
    const report = { tenantId: 'tenant-A', isSystem: true, accountId: null };
    const account = { id: 'someone-else', dTenants: ['tenant-A'] };

    expect(reportingIsReportVisible(report, account)).toBe(true);
  });

  it('a private (non-system) row is visible only to its owning account', () => {
    const report = { tenantId: 'tenant-A', isSystem: false, accountId: 'owner-1' };
    const owner = { id: 'owner-1', dTenants: ['tenant-A'] };
    const stranger = { id: 'stranger-1', dTenants: ['tenant-A'] };

    expect(reportingIsReportVisible(report, owner)).toBe(true);
    expect(reportingIsReportVisible(report, stranger)).toBe(false);
  });

  it('a private row within the right tenant but wrong owner is still hidden', () => {
    const report = { tenantId: null, isSystem: false, accountId: 'owner-1' };
    const stranger = { id: 'stranger-1', dTenants: ['tenant-A'] };

    expect(reportingIsReportVisible(report, stranger)).toBe(false);
  });
});
