import { sapPullPendingEvent } from './sap-pull-pending.event.js';

describe('sapPullPendingEvent()', () => {
  it('names the doorbell after the business object code', () => {
    expect(sapPullPendingEvent('BusinessPartner')).toBe(
      'sapIntegration.sapPullRecord.pending.BusinessPartner',
    );
  });

  it('gives each business object its own doorbell', () => {
    expect(sapPullPendingEvent('A')).not.toBe(sapPullPendingEvent('B'));
  });
});
