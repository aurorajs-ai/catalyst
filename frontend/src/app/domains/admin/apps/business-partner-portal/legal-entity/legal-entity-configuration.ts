import { type BusinessPartnerPortalLegalEntity } from '@src/src/app/aurora.types';

/**
 * The legal entity reads mail, so only mailboxes with an inbound provider can be linked.
 * `isNull: false`, never `ne: null`: the latter never matches in the Query DSL.
 */
export const LEGAL_ENTITY_MAILBOX_OPTIONS_WHERE = { inboundProvider: { isNull: false } } as const;

/** The piece of a legal entity's invoice-reception configuration that is missing or failing. */
export type LegalEntityConfigurationIssue =
  | 'EXTERNAL_ID_MISSING'
  | 'MAILBOX_NOT_LINKED'
  | 'MAILBOX_CONNECTION_ERROR'
  | 'MAILBOX_NOT_CONFIGURED';

type LegalEntityConfigurationSubject = Pick<
  BusinessPartnerPortalLegalEntity,
  'externalId' | 'mailboxId'
> & { mailbox?: { inboundStatus?: string | null } | null };

/**
 * The configuration is complete when the list is empty: an `externalId` and a linked mailbox whose
 * inbound status is CONFIGURED or VERIFIED. The read must request `relations: { mailbox: true }`.
 */
export function legalEntityConfigurationIssues(
  legalEntity: LegalEntityConfigurationSubject,
): LegalEntityConfigurationIssue[] {
  const issues: LegalEntityConfigurationIssue[] = [];

  if (!legalEntity.externalId) issues.push('EXTERNAL_ID_MISSING');

  if (!legalEntity.mailboxId || !legalEntity.mailbox) {
    issues.push('MAILBOX_NOT_LINKED');
  } else if (legalEntity.mailbox.inboundStatus === 'CONNECTION_ERROR') {
    issues.push('MAILBOX_CONNECTION_ERROR');
  } else if (
    legalEntity.mailbox.inboundStatus !== 'CONFIGURED' &&
    legalEntity.mailbox.inboundStatus !== 'VERIFIED'
  ) {
    issues.push('MAILBOX_NOT_CONFIGURED');
  }

  return issues;
}
