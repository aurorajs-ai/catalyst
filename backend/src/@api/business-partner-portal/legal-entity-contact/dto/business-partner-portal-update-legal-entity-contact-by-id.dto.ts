/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class BusinessPartnerPortalUpdateLegalEntityContactByIdDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier for the legal entity contact. UUID v4 format, generated automatically oncreation. Used as primary key for referencing this contact across the system.',
  })
  id: string;

  @ApiProperty({
    type: String,
    description:
      "Foreign key reference to the legal entity this contact belongs to. Each contact receivesnotices for exactly one legal entity. Required field establishing the many-to-onerelationship. Indexed for efficient queries when loading all contacts of a legal entity.Constraint avoided to stay consistent with this bounded context's other parent-childrelationships (see partner-contact.businessPartnerId).",
    example: '30f3bfa2-08d5-5c1b-a4a3-bacace167bbb',
  })
  legalEntityId?: string;

  @ApiProperty({
    type: String,
    description:
      'Full name of the contact person who receives invoice-processing notices for this legalentity. Required to address the notice recipient in outgoing emails.',
  })
  name?: string;

  @ApiProperty({
    type: String,
    description:
      'Email address where the subscribed notices are delivered via the platform Mailer. Required —a contact exists only to receive notices. Indexed for lookup.',
  })
  email?: string;

  @ApiProperty({
    type: String,
    description:
      'Language in which this contact receives notice emails. Foreign key to the platform languagecatalog (common/lang); the constraint is avoided because the catalog may be served by anon-table adapter. NULL means the platform fallback language is used.',
    example: '49137b2e-9cb8-538d-ae8c-f46affabe417',
  })
  langId?: string;

  @ApiProperty({
    type: Array,
    description:
      'Closed catalog of invoice-processing notice types this contact is subscribed to (PRD F13):DUPLICATE_INVOICE (duplicidad), BLOCKED_WITHOUT_SUPPLIER (factura bloqueada sin proveedor),INVOICE_IN_REVIEW (factura en revisión), SAP_SEND_ERROR (error de envío a SAP), HOLD_RELEASED(retención liberada), INCOMPLETE_LEGAL_ENTITY_CONFIGURATION (configuración de sociedadincompleta), SUPPLIER_TIN_MISMATCH (el CIF del proveedor leído en la factura no coincide conel del proveedor asignado). A value outside this catalog is rejected at create and update time by ahand-written guard in the handlers, not by the generated array type handler. NULL or emptyarray means this contact receives no notices.',
  })
  notificationTypes?: string[];

  @ApiProperty({
    type: Boolean,
    description:
      'Indicates whether this contact currently receives notices. When false, the contact ispreserved for audit but skipped by the notification flow. Use instead of hard deletion tokeep the notice-delivery history consistent. Defaults to true.',
  })
  isActive?: boolean;
}
