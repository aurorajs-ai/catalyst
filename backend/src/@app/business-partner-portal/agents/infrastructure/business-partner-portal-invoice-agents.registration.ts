import {
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
} from '@app/business-partner-portal/agents/index.js';
import {
  businessPartnerPortalDropExtraFields,
  businessPartnerPortalReadExtraFieldKeys,
} from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  type IStorageAccountFileManager,
} from '@bridges/storage-account/file-manager/index.js';
import {
  TOOLS_AGENT_REGISTRAR,
  type IToolsAgentRegistrar,
  type ToolsAgentDocument,
} from '@bridges/tools/agent/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  type IToolsCustomFieldDefinitionReader,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';

/** Declares the agents that read supplier invoices, whichever adapter is bound to the ports. */
@Injectable()
export class BusinessPartnerPortalInvoiceAgentsRegistration implements OnModuleInit {
  constructor(
    @Inject(TOOLS_AGENT_REGISTRAR) private readonly registrar: IToolsAgentRegistrar,
    private readonly findDocumentService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IToolsCustomFieldDefinitionReader,
  ) {}

  onModuleInit(): void {
    const readDocument = (reference: string) => this.readDocument(reference);

    // Step 1 reads the ENCRYPTED custom fields: their values are stored encrypted and nowhere else.
    this.registrar.register(BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT, {
      readDocument,
      removeSecrets: async (answer) =>
        businessPartnerPortalDropExtraFields(
          answer,
          (await businessPartnerPortalReadExtraFieldKeys(this.definitionReader)).encrypted,
        ),
    });
    this.registrar.register(BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT, { readDocument });
    this.registrar.register(BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT, { readDocument });
  }

  /** The reference of a run is the id of its supplier document. */
  private async readDocument(reference: string): Promise<ToolsAgentDocument> {
    const document = await this.findDocumentService.main(reference);
    const file = document?.file as {
      filename: string;
      mimetype: string;
      relativePathSegments: string[];
      containerName?: string;
      visibility?: 'public' | 'private';
    } | null;

    if (!file) {
      throw new Error(`Supplier document ${reference} has no stored file`);
    }

    const { filename, mimetype, relativePathSegments, containerName, visibility } = file;
    const content = await this.fileManager.readFile({
      filename,
      relativePathSegments,
      containerName,
      visibility,
    });

    return { mediaType: mimetype, content, reference };
  }
}
