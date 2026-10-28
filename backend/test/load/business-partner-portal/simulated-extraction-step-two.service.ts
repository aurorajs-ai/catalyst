import { BusinessPartnerPortalExtractionStepTwoEmptyService } from '@app/business-partner-portal/shared/extraction-step-two/index.js';
import type { BusinessPartnerPortalExtractionStepTwoResult } from '@app/business-partner-portal/shared/index.js';
import { setTimeout as sleep } from 'node:timers/promises';

/**
 * Load-test stand-in for the Anthropic step two adapter: the empty adapter's answer (every step 1
 * value stays) delivered after a fixed latency, as a real model call would take.
 */
export class SimulatedExtractionStepTwoService extends BusinessPartnerPortalExtractionStepTwoEmptyService {
  constructor(private readonly latencyMs: number) {
    super();
  }

  override async submit(
    ..._request: unknown[]
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    if (this.latencyMs > 0) {
      await sleep(this.latencyMs);
    }

    return super.submit();
  }
}
