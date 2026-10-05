/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-trace.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdatePurchaseInvoiceTracesDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the trace row. UUID v4 format, generated automatically on creation.',
  })
  id?: string;

  @ApiProperty({
    type: String,
    description:
      'Foreign key linking to the invoice this event happened to. Required: every trace row belongs to one invoice. Used to read the whole trace of an invoice. Declared without a database constraint, like the other children of the invoice.',
    example: '37ced715-d197-5a83-b1f4-24c3f9e0964c',
  })
  purchaseInvoiceHeaderId?: string;

  @ApiProperty({
    enum: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
    description:
      'Kind of event the row records, which fixes the shape of detail. RULE_ACTION: one action executed by the rules engine, written by the rules engine recorder, one row per action of every matched rule of one evaluation. EXTRACTION_HANDLER_ERROR: a listener of the purchase invoice extracted event failed, written by the extraction flow, which then moves the invoice to review. State changes are not traced here, the state machine history holds them. Further event types are added together with the code that writes them.',
  })
  eventType?: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the iam account whose operation caused the event. NULL when the system acted (a job, the ingestion pipeline). Has a relationship to the iam account so the trace can show who acted, but deliberately NO foreign key (avoidConstraint), as in the state machine history: the trace must survive the deletion of an account, and the relationship then resolves to null. Only internal code writes it.',
    example: '2416bff4-0667-5c51-bfa8-728f9a07454f',
  })
  accountId?: string;

  @ApiProperty({
    type: Object,
    description:
      'Content of the event, whose shape depends on eventType. For RULE_ACTION it holds the rule (ruleId, ruleName, priority), the action (actionId, actionTypeCode, sort, parameters) and its result (status, output, error). For EXTRACTION_HANDLER_ERROR it holds the event name and the error (name, message). Stored as a snapshot of what the rules engine reported, so the trace stays readable after the rule or the action is edited or deleted.',
  })
  detail?: any;
}
