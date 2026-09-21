/**
 * @rule BR-BPP-LEGAL-ENTITY-001
 *
 * A legal entity is ready for the automatic invoice ingestion flow only when
 * all three of its ERP/mailbox coordinates are present: the SAP company code
 * (externalId), the reception mailbox address, and its credentials. The
 * caller decides which values to pass (payload-only for create, merged with
 * the persisted record for update) — this function only judges presence.
 */
export interface BusinessPartnerPortalLegalEntityConfigurationInput {
  externalId?: string | null;
  mailboxAddress?: string | null;
  mailboxCredentials?: string | null;
}

export function businessPartnerPortalComputeLegalEntityConfigurationComplete(
  input: BusinessPartnerPortalLegalEntityConfigurationInput,
): boolean {
  return (
    Boolean(input.externalId) && Boolean(input.mailboxAddress) && Boolean(input.mailboxCredentials)
  );
}
