/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import {
  BusinessPartnerPortalTestMailboxConnectionResult,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER } from '@app/business-partner-portal/shared/mailbox-ingestion/index.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { IToolsMailboxInbound, TOOLS_MAILBOX_INBOUND } from '@bridges/tools/mailbox/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

// #region customizations
// Result codes of a legal entity whose mailbox is not usable: the test never reaches the mailbox.
// Not port codes: the reader is not called.
const MAILBOX_NOT_LINKED = 'MAILBOX_NOT_LINKED';
const MAILBOX_NOT_CONFIGURED = 'MAILBOX_NOT_CONFIGURED';
const MAILBOX_CONNECTION_ERROR = 'MAILBOX_CONNECTION_ERROR';
// #endregion

@Injectable()
export class BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler {
  // #region customizations
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    @Inject(TOOLS_MAILBOX_INBOUND) private readonly mailboxInbound: IToolsMailboxInbound,
    private readonly mailboxReader: MailboxReaderService,
  ) {}
  // #endregion

  // No @ApplySchema on purpose: only `payload.id` is read, so there is nothing to sanitize.

  /**
   * Checks that the Inbox of the linked catalog mailbox exists and creates the processed folder
   * when it is missing, with the connection the `tools` inbound port resolves, and reports the
   * folders it created. Creating that folder is the only write: the status of the mailbox belongs
   * to the catalog's own test, and the processed folder is the only requirement this test adds
   * because the catalog does not know it.
   */
  async main(
    payload:
      | BusinessPartnerPortalUpdateLegalEntityByIdInput
      | BusinessPartnerPortalUpdateLegalEntityByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalTestMailboxConnectionResult> {
    // #region customizations
    const legalEntity = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalLegalEntity with id: ${payload.id}, not found`,
      );
    }

    if (!legalEntity.mailboxId) {
      return { success: false, errorCode: MAILBOX_NOT_LINKED, createdFolders: [] };
    }

    const resolution = await this.mailboxInbound.resolveConnection(legalEntity.mailboxId);

    if (resolution.status === 'NOT_CONFIGURED') {
      return { success: false, errorCode: MAILBOX_NOT_CONFIGURED, createdFolders: [] };
    }
    if (resolution.status === 'CONNECTION_ERROR') {
      return { success: false, errorCode: MAILBOX_CONNECTION_ERROR, createdFolders: [] };
    }
    // A secret this server cannot decrypt is a credential that cannot work.
    if (resolution.status === 'UNDECRYPTABLE') {
      return {
        success: false,
        errorCode: MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        createdFolders: [],
      };
    }

    let created: boolean;
    try {
      // Resolving the parent Inbox fails with FOLDER_NOT_FOUND before anything is created.
      created = await this.mailboxReader.ensureFolder(
        resolution.connection,
        BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
      );
    } catch (error) {
      // A rejected credential, an unreachable mailbox or a missing folder is the ANSWER of the
      // test. Anything else is a bug and surfaces as one.
      if (error instanceof MailboxReaderError) {
        return { success: false, errorCode: error.code, createdFolders: [] };
      }
      throw error;
    }

    return {
      success: true,
      createdFolders: created ? [BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER] : [],
    };
    // #endregion
  }
}
