import { ProductionPlanningProductionOrderHeaderStatusEnum as Status } from '@src/src/app/aurora.types';
import {
  canProvisionProductionOrderHeader,
  isProvisionableStatus,
} from './production-order-header.derive';

describe('isProvisionableStatus', () => {
  it('is true only for PENDING', () => {
    expect(isProvisionableStatus(Status.PENDING)).toBe(true);
  });

  it('is false for every other status', () => {
    expect(isProvisionableStatus(Status.PROVISIONED)).toBe(false);
    expect(isProvisionableStatus(Status.IN_PROGRESS)).toBe(false);
    expect(isProvisionableStatus(Status.DONE)).toBe(false);
    expect(isProvisionableStatus(Status.CANCELLED)).toBe(false);
    expect(isProvisionableStatus(Status.ON_HOLD)).toBe(false);
  });

  it('is false when the campaign has not loaded yet', () => {
    expect(isProvisionableStatus(undefined)).toBe(false);
    expect(isProvisionableStatus(null)).toBe(false);
  });
});

describe('canProvisionProductionOrderHeader', () => {
  it('allows provisioning a PENDING campaign in edit mode with the update permission', () => {
    expect(canProvisionProductionOrderHeader('edit', Status.PENDING, true)).toBe(true);
  });

  it('rejects a non-PENDING campaign in edit mode, even with the permission', () => {
    expect(canProvisionProductionOrderHeader('edit', Status.PROVISIONED, true)).toBe(false);
    expect(canProvisionProductionOrderHeader('edit', Status.IN_PROGRESS, true)).toBe(false);
  });

  it('rejects in "new" mode regardless of status or permission — no persisted campaign yet', () => {
    expect(canProvisionProductionOrderHeader('new', Status.PENDING, true)).toBe(false);
  });

  it('rejects when the campaign has not loaded yet', () => {
    expect(canProvisionProductionOrderHeader('edit', undefined, true)).toBe(false);
    expect(canProvisionProductionOrderHeader('edit', null, true)).toBe(false);
  });

  it('rejects a PENDING campaign in edit mode when the session lacks the update permission', () => {
    expect(canProvisionProductionOrderHeader('edit', Status.PENDING, false)).toBe(false);
  });

  // Non-tautological guard: proves mode, status and permission are independent checks.
  it('requires ALL three conditions together — edit mode AND PENDING AND permitted', () => {
    expect(canProvisionProductionOrderHeader('new', Status.PENDING, true)).toBe(false);
    expect(canProvisionProductionOrderHeader('edit', Status.PROVISIONED, true)).toBe(false);
    expect(canProvisionProductionOrderHeader('edit', Status.PENDING, false)).toBe(false);
    expect(canProvisionProductionOrderHeader('edit', Status.PENDING, true)).toBe(true);
  });
});
