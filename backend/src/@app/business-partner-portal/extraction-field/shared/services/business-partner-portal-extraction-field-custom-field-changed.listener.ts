import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { BusinessPartnerPortalExtractionFieldCustomReconcilerService } from './business-partner-portal-extraction-field-custom-reconciler.service.js';

/**
 * Re-runs the CUSTOM reconciliation of the extraction field dictionary when a custom field
 * definition or group changes. A group event counts too: its `entityTypes` decides whether a
 * definition applies to the header or the line. The payload is ignored — a full reconcile is two
 * reads, and an event about another entity type simply finds nothing to change.
 *
 * Subscribes to the `tools` event names as strings (one decorator per name: an array registers a
 * single name). Fire-and-forget: the event loader logs a failure and never reaches the `tools`
 * operation, so there is no `try/catch` here.
 *
 * @rule BR-BPP-EXTRACTION-FIELD-005
 */
@Injectable()
export class BusinessPartnerPortalExtractionFieldCustomFieldChangedListener {
  constructor(
    private readonly reconciler: BusinessPartnerPortalExtractionFieldCustomReconcilerService,
  ) {}

  @OnEvent('tools.customFieldDefinition.created')
  @OnEvent('tools.customFieldDefinition.updated')
  @OnEvent('tools.customFieldDefinition.deleted')
  @OnEvent('tools.customFieldGroup.created')
  @OnEvent('tools.customFieldGroup.updated')
  @OnEvent('tools.customFieldGroup.deleted')
  async main(): Promise<void> {
    await this.reconciler.main();
  }
}
