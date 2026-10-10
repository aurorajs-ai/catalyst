/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalTestMailboxConnectionResult,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.service.js';
import { businessPartnerPortalComputeLegalEntityConfigurationComplete } from '@app/business-partner-portal/legal-entity/shared/functions/business-partner-portal-compute-legal-entity-configuration-complete.function.js';
import {
  BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS,
  BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
  businessPartnerPortalBuildLegalEntityMailboxConnection,
} from '@app/business-partner-portal/shared/mailbox-ingestion/index.js';
import {
  MAILBOX_INBOX_FOLDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

// #region customizations
// Result code of a legal entity that lacks its provider, address or credentials: the test never
// reaches the mailbox. Not a port code: the port is not called.
const CONFIGURATION_INCOMPLETE = 'CONFIGURATION_INCOMPLETE';
// #endregion

@Injectable()
export class BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler {
  // #region customizations
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdateLegalEntityByIdService,
    private readonly mailboxReader: MailboxReaderService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: only `payload.id` is read, so there is nothing to sanitize, and the
  // decorator would only reject a payload for carrying a readOnly key this handler ignores anyway.

  /**
   * @rule BR-BPP-LEGAL-ENTITY-003
   *
   * A successful test is the way back from `isConfigurationComplete = false`: the flag is
   * recomputed by presence over the persisted record and written, through the update service
   * (the field is readOnly, so a handler with @ApplySchema would reject it), only when it changes.
   * A failed test writes nothing.
   */
  async main(
    payload:
      | BusinessPartnerPortalUpdateLegalEntityByIdInput
      | BusinessPartnerPortalUpdateLegalEntityByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTestMailboxConnectionResult> {
    // #region customizations
    // The PERSISTED record, read through the service (a handler's @Format would mask the
    // credentials): the test checks what the ingestion would use, never what the client sends.
    const legalEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntity with id: ${payload.id}, not found`,
      );
    }

    const built = businessPartnerPortalBuildLegalEntityMailboxConnection(legalEntity);

    if (
      built.status === BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.INCOMPLETE
    ) {
      return { success: false, errorCode: CONFIGURATION_INCOMPLETE };
    }

    // Credentials this server cannot decrypt are credentials that cannot work.
    if (
      built.status === BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.UNDECRYPTABLE
    ) {
      return { success: false, errorCode: MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS };
    }

    try {
      await this.mailboxReader.testConnection(built.connection, [
        MAILBOX_INBOX_FOLDER,
        BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
      ]);
    } catch (error) {
      // A rejected credential, an unreachable mailbox or a missing folder is the ANSWER of the
      // test. Anything else is a bug and surfaces as one.
      if (error instanceof MailboxReaderError) {
        return { success: false, errorCode: error.code };
      }
      throw error;
    }

    const isConfigurationComplete =
      businessPartnerPortalComputeLegalEntityConfigurationComplete(legalEntity);

    if (isConfigurationComplete !== legalEntity.isConfigurationComplete) {
      await this.updateByIdService.main(
        { id: legalEntity.id, isConfigurationComplete },
        constraint,
        handlerMeta,
      );
    }

    return { success: true };
    // #endregion
  }
}
