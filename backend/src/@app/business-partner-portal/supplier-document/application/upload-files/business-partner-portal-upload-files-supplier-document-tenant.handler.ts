/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  IamAccount,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/index.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import {
  BusinessPartnerPortalSupplierDocumentEnqueueError,
  BusinessPartnerPortalSupplierDocumentReceptionService,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
import { ApplySchema, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFileUploadedInput,
} from '@bridges/storage-account/file-manager/index.js';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import {
  businessPartnerPortalAssertAllowedSupplierDocumentMimetype,
  businessPartnerPortalPinSupplierDocumentUploadPath,
} from './business-partner-portal-upload-files-supplier-document.handler.js';

// #region customizations
/**
 * Tenant variant of the upload-files payload — the supplier uploads THEIR OWN
 * document. Unlike the non-tenant payload there is deliberately NO
 * `businessPartnerId`/`tenantId` field: the owner is ALWAYS derived
 * server-side from the authenticated account's linked
 * BusinessPartnerPortalPartnerContact (never trusted from client input).
 * See `main()` for the lookup.
 */
export interface BusinessPartnerPortalUploadFilesSupplierDocumentTenantPayload {
  id: string;
  documentNumber?: string | null;
  documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
  supplierInvoiceNumber?: string | null;
  supplierInvoiceDate?: Date | string | null;
  supplierInvoiceAmount?: number | null;
  currencyCode?: string | null;
  supplierNotes?: string | null;
  files: StorageAccountFileManagerFileUploadedInput[];
}
// #endregion

@Injectable()
export class BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler {
  constructor(
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
    private readonly fileManager: IStorageAccountFileManager,
    private readonly getPartnerContactsService: BusinessPartnerPortalGetPartnerContactsService,
    private readonly receptionService: BusinessPartnerPortalSupplierDocumentReceptionService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
  ) {}

  // Validates the client-supplied fields against the aggregate schema before they reach
  // persistence. `payload` is not aggregate-shaped (it carries `files`, has no
  // `tenantId`/`businessPartnerId`/`receptionChannel`), but sanitizeRecord only acts on
  // schema keys PRESENT in the payload, so this is safe.
  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantPayload,
    handlerMeta?: HandlerMeta & { currentAccount?: IamAccount },
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // #region customizations
    const currentAccount = handlerMeta?.currentAccount;

    if (!currentAccount) {
      throw new UnauthorizedException(
        '[BusinessPartnerPortalUploadFilesSupplierDocumentTenant] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    if (payload.files.length !== 1) {
      throw new BadRequestException(
        'BusinessPartnerPortalSupplierDocument accepts exactly one file per upload.',
      );
    }

    // The owner (businessPartnerId/tenantId) is ALWAYS resolved server-side
    // from the authenticated account's linked partner-contact — the tenant
    // payload has no such fields, so there is nothing client-supplied to
    // trust or distrust here; this lookup is the single source of truth.
    //
    // Query ALL matching contacts (not `find`'s first-match) so a
    // one-to-many accountId -> partner-contact link is never silently
    // resolved to an arbitrary row — mirrors the sibling ambiguity guard in
    // BusinessPartnerPortalIamProvisioningService (getPartnerContactsService +
    // ConflictException when more than one row matches).
    const partnerContacts = await this.getPartnerContactsService.main(
      { where: { accountId: { eq: currentAccount.id } } },
      undefined,
      handlerMeta,
    );

    if (partnerContacts.length === 0) {
      throw new ForbiddenException(
        '[BusinessPartnerPortalUploadFilesSupplierDocumentTenant] The authenticated account has no linked supplier-portal contact.',
      );
    }

    if (partnerContacts.length > 1) {
      throw new ConflictException(
        `[BusinessPartnerPortalUploadFilesSupplierDocumentTenant] Account ${currentAccount.id} is linked to more than one supplier-portal contact; ambiguous upload owner.`,
      );
    }

    const [partnerContact] = partnerContacts;

    const [clientFile] = payload.files;
    businessPartnerPortalAssertAllowedSupplierDocumentMimetype(clientFile.file.mimetype);

    // Never trust the client-supplied `id` / `relativePathSegments` /
    // `containerName` — pin them server-side, partitioned by the
    // SERVER-derived owner (never the client payload, which has no such
    // fields to begin with).
    const pinnedFile = businessPartnerPortalPinSupplierDocumentUploadPath(clientFile, {
      tenantId: partnerContact.tenantId,
      businessPartnerId: partnerContact.businessPartnerId,
    });

    // BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS
    // private — a FIXED policy, no per-file or runtime toggle. The read side
    // (find-by-id handlers) signs `file.url` per-read via the cross-BC
    // signed-url port before returning it.
    const [uploadedFile] = await this.fileManager.uploadFiles([pinnedFile], {
      visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
    });

    try {
      await this.receptionService.main(
        {
          id: payload.id,
          tenantId: partnerContact.tenantId,
          businessPartnerId: partnerContact.businessPartnerId,
          // The portal (supplier) upload is always PORTAL; the channel is never read
          // from the payload.
          receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.PORTAL,
          documentNumber: payload.documentNumber,
          documentType: payload.documentType,
          status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
          file: uploadedFile,
          supplierInvoiceNumber: payload.supplierInvoiceNumber,
          supplierInvoiceDate: payload.supplierInvoiceDate,
          supplierInvoiceAmount: payload.supplierInvoiceAmount,
          currencyCode: payload.currencyCode,
          supplierNotes: payload.supplierNotes,
          retryCount: 0,
          isArchived: false,
        },
        handlerMeta,
      );
    } catch (error) {
      // The document is persisted and references the blob: only its extraction job is missing.
      if (error instanceof BusinessPartnerPortalSupplierDocumentEnqueueError) throw error;

      // The blob is already written at this point — delete it (best-effort,
      // never masking the original error) instead of leaving an orphan file
      // with no aggregate referencing it.
      await this.fileManager
        .deleteFile({
          filename: uploadedFile.filename,
          relativePathSegments: uploadedFile.relativePathSegments,
          containerName: uploadedFile.containerName,
          // The upload was private: deleteFile must target the private side.
          visibility: uploadedFile.visibility,
        })
        .catch(() => undefined);
      throw error;
    }

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
    // #endregion
  }
}
