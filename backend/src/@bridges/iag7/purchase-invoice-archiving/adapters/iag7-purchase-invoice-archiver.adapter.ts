import {
  IAG7_SFTP_CONFIG_STATUS,
  IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE,
  Iag7SftpClient,
  Iag7SftpClientError,
  iag7BuildArchiveFilename,
  iag7BuildArchiveRemotePath,
  iag7ResolveSftpConfig,
  type Iag7SftpClientErrorKind,
  type Iag7SftpConfig,
} from '@app/iag7/sftp/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
  type BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement,
  type BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult,
  type BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode,
  type BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  type IBusinessPartnerPortalPurchaseInvoiceArchiver,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import {
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';

const CODE_OF_CLIENT_ERROR: Record<
  Iag7SftpClientErrorKind,
  BusinessPartnerPortalPurchaseInvoiceArchiveErrorCode
> = {
  INVALID_CREDENTIALS: CODE.INVALID_CREDENTIALS,
  HOST_KEY_MISMATCH: CODE.HOST_KEY_MISMATCH,
  CONNECTION_FAILED: CODE.CONNECTION_FAILED,
  UPLOAD_FAILED: CODE.UPLOAD_FAILED,
};

/**
 * The `iag7` adapter of the portal's "archive purchase invoice" port: it archives the invoice file
 * in the SFTP of its legal entity. The anti-corruption layer owns every SFTP convention, so the
 * portal stays archive-agnostic:
 *
 * - the SFTP settings are custom fields of the legal entity (group `iag7SftpArchive`), read by key
 *   through `TOOLS_CUSTOM_FIELD_VALUE_STORE`; the password is decrypted right before the connection;
 * - the file goes to `base/YYYY/MM/supplier/legalEntity[/paymentMethod]/<number>_<invoiceId>.<ext>`,
 *   built from the SAP codes of the payload, with every value sanitized as one level;
 * - the failures of the SFTP client become the failures of the port: incomplete settings and a
 *   password this server cannot decrypt (or the server refuses) are configuration errors, a
 *   connection or upload failure can be retried.
 *
 * It never deletes anything: the same path is overwritten, which makes a retry harmless.
 */
@Injectable()
export class Iag7PurchaseInvoiceArchiverAdapter implements IBusinessPartnerPortalPurchaseInvoiceArchiver {
  readonly isEnabled = true;

  constructor(
    private readonly client: Iag7SftpClient,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
  ) {}

  async archive(
    payload: BusinessPartnerPortalPurchaseInvoiceArchivePayload,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveAcknowledgement> {
    const config = await this.resolveConfig(payload.legalEntityId);
    const remotePath = iag7BuildArchiveRemotePath({
      basePath: config.basePath,
      invoiceDate: payload.invoiceDate,
      supplierExternalId: payload.supplierExternalId,
      legalEntityExternalId: payload.legalEntityExternalId,
      paymentMethodCode: payload.paymentMethodCode,
      filename: iag7BuildArchiveFilename({
        supplierInvoiceNumber: payload.supplierInvoiceNumber,
        invoiceId: payload.invoiceId,
        extension: payload.file.extension,
      }),
    });

    try {
      await this.client.upload(config, remotePath, payload.file.content);
    } catch (error) {
      throw this.toPortError(error);
    }

    return { remotePath };
  }

  async testConnection(
    legalEntityId: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceArchiveConnectionTestResult> {
    try {
      await this.client.testConnection(await this.resolveConfig(legalEntityId));
    } catch (error) {
      // An incomplete configuration, a refused login or an unreachable server is the ANSWER of the
      // test. Anything else is a bug and surfaces as one.
      const failure = this.toPortError(error);

      return { success: false, errorCode: failure.code };
    }

    return { success: true };
  }

  private async resolveConfig(legalEntityId: string): Promise<Iag7SftpConfig> {
    const resolved = iag7ResolveSftpConfig(
      await this.customFieldValues.readByKey(IAG7_SFTP_CUSTOM_FIELD_ENTITY_TYPE, legalEntityId),
    );

    if (resolved.status === IAG7_SFTP_CONFIG_STATUS.READY) return resolved.config;

    // Credentials this server cannot decrypt are credentials that cannot work.
    throw resolved.status === IAG7_SFTP_CONFIG_STATUS.INCOMPLETE
      ? new BusinessPartnerPortalPurchaseInvoiceArchiveError(
          'The SFTP archive configuration of the legal entity is incomplete',
          { code: CODE.CONFIGURATION_INCOMPLETE },
        )
      : new BusinessPartnerPortalPurchaseInvoiceArchiveError(
          'The SFTP password of the legal entity cannot be decrypted',
          { code: CODE.INVALID_CREDENTIALS },
        );
  }

  /** The failures of the port stay as they are, the client's are translated, anything else is a bug. */
  private toPortError(error: unknown): BusinessPartnerPortalPurchaseInvoiceArchiveError {
    if (error instanceof BusinessPartnerPortalPurchaseInvoiceArchiveError) return error;

    if (error instanceof Iag7SftpClientError) {
      return new BusinessPartnerPortalPurchaseInvoiceArchiveError(error.message, {
        code: CODE_OF_CLIENT_ERROR[error.kind],
      });
    }

    throw error;
  }
}
