/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { LacremShipmentStatusEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class LacremShipmentDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the shipment record. UUID v4 format, generated automatically oncreation. Used as primary key and for querying the detail of a specific sync attempt.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing sequential identifier. Provides a human-readable insertion-ordernumber useful for pagination and correlating log lines with records during incidentinvestigation. Required by Aurora aggregate conventions.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp at which the synchronization attempt was executed (start time). Indexed toallow efficient filtering of the dashboard by date range. Stored as UTC; the frontendconverts to local time for display. Used together with attemptNumber to identify allattempts within a single scheduled run.',
  })
  executedAt: string;

  @ApiProperty({
    enum: LacremShipmentStatusEnum,
    description:
      'Final outcome of the synchronization attempt. SUCCESS means the payload was acceptedby the Lacrem API. FAIL means the attempt did not complete successfully (network error,upstream rejection, or unhandled exception). Indexed to support filtering the dashboardby outcome, which is the primary triage dimension for operations staff.',
  })
  status: LacremShipmentStatusEnum;

  @ApiProperty({
    type: Number,
    description:
      'Ordinal number of this attempt within the scheduled run (1, 2, or 3). The sync policyallows up to 3 attempts with a 15-minute gap between each. Knowing the attempt numberlets operations staff determine whether a FAIL was a transient issue (attempt 1) or apersistent failure (attempt 3), and correlate multiple Shipment records to the samescheduled trigger.',
  })
  attemptNumber: number;

  @ApiProperty({
    type: Object,
    description:
      'JSON body sent to the Lacrem API in this attempt. Stored for forensic debugging: if aFAIL occurs, operations staff can inspect the exact data that was pushed withoutre-running the sync. NULL when the failure happened before the push step (e.g., duringSAP pull or transformation), meaning no payload was ever sent.',
  })
  payload?: any;

  @ApiProperty({
    type: String,
    description:
      'Raw response body received from the Lacrem API (or the error message when no HTTPresponse was available). Stored as text because the upstream API response format maychange over time and we want to preserve the exact string for debugging. NULL on apre-push failure or when the API returned an empty body.',
  })
  response?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the Shipment record was inserted into the database. Automatically seton creation. Part of the Aurora standard audit trail; distinct from executedAt (whichis the sync start time set by the cron service, not the DB insertion time).',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last modification to this Shipment record. Automatically updated onany field change. In normal operation Shipment records are write-once, so this willequal createdAt. Present for Aurora standard compliance and soft-delete mechanics.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Soft-delete timestamp. NULL indicates an active record. When set, the record isexcluded from normal queries but preserved for audit trail and historical integrity.Shipment records are operational logs and should rarely be deleted; this field supportsthe Aurora soft-delete pattern for data-lifecycle compliance if needed.',
  })
  deletedAt?: string;
}
