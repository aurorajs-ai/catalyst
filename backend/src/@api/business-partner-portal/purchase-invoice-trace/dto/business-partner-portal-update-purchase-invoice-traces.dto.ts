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
      'Kind of event the row records, which fixes the shape of detail. RULE_ACTION: one action executed by the rules engine, written by the rules engine recorder, one row per action of every matched rule of one evaluation. State changes are not traced here, the state machine history holds them. Further event types are added together with the code that writes them.',
  })
  eventType?: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;

  @ApiProperty({
    type: String,
    description:
      'Identifier of the iam account whose operation caused the event. NULL when the system acted (a job, the ingestion pipeline). Deliberately no relationship and no foreign key, as in the state machine history: the trace must survive the deletion of an account, and only internal code writes it.',
  })
  accountId?: string;

  @ApiProperty({
    type: Object,
    description:
      'Content of the event, whose shape depends on eventType. For RULE_ACTION it holds the rule (ruleId, ruleName, priority), the action (actionId, actionTypeCode, sort, parameters) and its result (status, output, error). Stored as a snapshot of what the rules engine reported, so the trace stays readable after the rule or the action is edited or deleted.',
  })
  detail?: any;
}
