import { BusinessPartnerPortalExtractionStepTwoEmptyService } from '@app/business-partner-portal/shared/extraction-step-two/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  BusinessPartnerPortalExtractionStepTwoService,
} from '@app/business-partner-portal/shared/index.js';
import { SimulatedExtractionStepTwoService } from './simulated-extraction-step-two.service.js';

const request = {
  document: { content: Buffer.from('fake'), mediaType: 'application/pdf', reference: 'document-1' },
  requestedFields: [],
  positions: [],
};

describe('SimulatedExtractionStepTwoService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is an implementation of the step two port', () => {
    expect(new SimulatedExtractionStepTwoService(0)).toBeInstanceOf(
      BusinessPartnerPortalExtractionStepTwoService,
    );
  });

  it('answers COMPLETED with the same answer as the empty adapter', async () => {
    const simulated = await new SimulatedExtractionStepTwoService(0).submit(request);
    const empty = await new BusinessPartnerPortalExtractionStepTwoEmptyService().submit();

    expect(simulated.status).toBe(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED);
    expect(simulated).toEqual(empty);
  });

  it('answers submit only after the configured latency', async () => {
    vi.useFakeTimers();
    const settled = vi.fn();

    const pending = new SimulatedExtractionStepTwoService(3000).submit(request).then(settled);

    await vi.advanceTimersByTimeAsync(2999);
    expect(settled).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(settled).toHaveBeenCalledTimes(1);
  });

  it('collect answers without waiting: nothing is ever pending', async () => {
    const result = await new SimulatedExtractionStepTwoService(60_000).collect();

    expect(result.status).toBe(BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED);
  });
});
