import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
  ToolsCustomFieldDefinitionTypeEnum,
} from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import type { HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
} from '@bridges/storage-account/file-manager/index.js';
import {
  IToolsCustomFieldDefinitionReader,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '../purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalExtractionStepTwoCurrentValuesService } from './business-partner-portal-extraction-step-two-current-values.service.js';
import { BusinessPartnerPortalExtractionStepTwoDecisionService } from './business-partner-portal-extraction-step-two-decision.service.js';
import type { BusinessPartnerPortalExtractionStepTwoDecisionField } from './business-partner-portal-extraction-step-two-decision.types.js';
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES } from './business-partner-portal-extraction-step-two-field-values.function.js';
import { BusinessPartnerPortalExtractionStepTwoUnrecoverableError } from './business-partner-portal-extraction-step-two-unrecoverable.error.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_VALUE_TYPE as VALUE_TYPE,
  type BusinessPartnerPortalExtractionStepTwoCurrentValues,
  type BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition,
  type BusinessPartnerPortalExtractionStepTwoSnapshot,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from './business-partner-portal-extraction-step-two-values.types.js';
import type {
  BusinessPartnerPortalExtractionStepTwoPosition,
  BusinessPartnerPortalExtractionStepTwoReconciliationRequest,
  BusinessPartnerPortalExtractionStepTwoRequest,
  BusinessPartnerPortalExtractionStepTwoRequestedField,
} from './business-partner-portal-extraction-step-two.types.js';

const { HEADER } = BusinessPartnerPortalExtractionFieldScopeEnum;
const { CUSTOM } = BusinessPartnerPortalExtractionFieldOriginEnum;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;

const VALUE_TYPE_OF_DEFINITION: Record<
  ToolsCustomFieldDefinitionTypeEnum,
  BusinessPartnerPortalExtractionStepTwoValueType
> = {
  [ToolsCustomFieldDefinitionTypeEnum.TEXT]: VALUE_TYPE.TEXT,
  [ToolsCustomFieldDefinitionTypeEnum.NUMBER]: VALUE_TYPE.NUMBER,
  [ToolsCustomFieldDefinitionTypeEnum.DATE]: VALUE_TYPE.DATE,
  [ToolsCustomFieldDefinitionTypeEnum.BOOLEAN]: VALUE_TYPE.BOOLEAN,
  [ToolsCustomFieldDefinitionTypeEnum.SELECT]: VALUE_TYPE.SELECT,
  [ToolsCustomFieldDefinitionTypeEnum.MULTISELECT]: VALUE_TYPE.MULTISELECT,
  [ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED]: VALUE_TYPE.ENCRYPTED,
};

/** Everything one attempt of the step 2 job works from, all of it read from persisted data. */
export interface BusinessPartnerPortalExtractionStepTwoContext {
  /** What the model receives. With no requested field the document is not even read. */
  request: BusinessPartnerPortalExtractionStepTwoRequest;
  /** The fields to read, with their choices set; the same list as `request.requestedFields`. */
  requestedFields: (BusinessPartnerPortalExtractionStepTwoDecisionField &
    Pick<BusinessPartnerPortalExtractionStepTwoRequestedField, 'valueType'>)[];
  current: BusinessPartnerPortalExtractionStepTwoCurrentValues;
  snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null;
  /** The active custom field definitions, keyed `SCOPE:code`. */
  customFields: Record<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>;
  /** The doubt is open: the document is doubtful and nobody accepted it. */
  isDoubtOpen: boolean;
  /** The reconciliation is asked: the doubt is open and no successful run made it. */
  isReconciliationRequested: boolean;
  /** The profile fields folded into the reconciliation; a run that makes it records them as requested. */
  reconciledFields: BusinessPartnerPortalExtractionStepTwoDecisionField[];
}

/**
 * Builds the context of one step 2 attempt from persisted data only: the original document from
 * storage, the stored snapshot, the current header and positions, the effective profile and the
 * custom field definitions with their active options. Nothing comes from the memory of the run that
 * enqueued the job, so a reprocess after a restart sees the invoice as it is stored now.
 *
 * @rule BR-BPP-PARTNER-EXTRACTION-FIELD-001
 */
@Injectable()
export class BusinessPartnerPortalExtractionStepTwoContextService {
  constructor(
    private readonly decisionService: BusinessPartnerPortalExtractionStepTwoDecisionService,
    private readonly currentValuesService: BusinessPartnerPortalExtractionStepTwoCurrentValuesService,
    private readonly getSupplierDocumentsService: BusinessPartnerPortalGetSupplierDocumentsService,
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER) private readonly fileManager: IStorageAccountFileManager,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IToolsCustomFieldDefinitionReader,
  ) {}

  async main(
    invoiceId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalExtractionStepTwoContext> {
    const { decision, snapshot } = await this.decisionService.main(invoiceId, handlerMeta);
    const current = await this.currentValuesService.main(invoiceId, handlerMeta);
    const { isDoubtOpen, isReconciliationRequested, reconciledFields } = decision;

    // With nothing to ask the document is not even read.
    if (decision.requestedFields.length === 0 && !isReconciliationRequested) {
      return {
        request: {
          document: { content: Buffer.alloc(0), mediaType: '' },
          requestedFields: [],
          positions: [],
          reconciliation: null,
        },
        requestedFields: [],
        current,
        snapshot,
        customFields: {},
        isDoubtOpen,
        isReconciliationRequested,
        reconciledFields,
      };
    }

    const customFields = await this.readCustomFields();
    const requestedFields = decision.requestedFields.map((field) => ({
      ...field,
      choices: this.choicesOf(field, customFields),
      valueType: this.valueTypeOf(field, customFields),
    }));

    return {
      request: {
        document: await this.readDocument(invoiceId, handlerMeta),
        requestedFields,
        positions: current.positions.map(
          (position): BusinessPartnerPortalExtractionStepTwoPosition => ({
            positionNumber: position.positionNumber,
            description: String(position.fixed.description ?? ''),
            quantity: Number(position.fixed.quantity),
            unitPrice: Number(position.fixed.unitPrice),
            positionTotal: Number(position.fixed.positionTotal),
          }),
        ),
        reconciliation: isReconciliationRequested
          ? this.reconciliationRequestOf(snapshot, reconciledFields)
          : null,
      },
      requestedFields,
      current,
      snapshot,
      customFields: Object.fromEntries(customFields),
      isDoubtOpen,
      isReconciliationRequested,
      reconciledFields,
    };
  }

  /**
   * What step 1 read, taken from the stored snapshot so an invoice read before this change works
   * too, plus the doubt reasons it stored and the profile context of each field being reconciled.
   */
  private reconciliationRequestOf(
    snapshot: BusinessPartnerPortalExtractionStepTwoSnapshot | null,
    reconciledFields: BusinessPartnerPortalExtractionStepTwoDecisionField[],
  ): BusinessPartnerPortalExtractionStepTwoReconciliationRequest {
    return {
      stepOneReading: {
        header: snapshot?.header ?? {},
        positions: (snapshot?.positions ?? []).map(({ position, taxes }) => ({ position, taxes })),
        taxBreakdowns: snapshot?.taxBreakdowns ?? [],
      },
      doubtReasons: snapshot?.doubtReasons ?? [],
      fieldContexts: reconciledFields.map((field) => ({
        code: field.code,
        dictionaryContext: field.dictionaryContext,
        profileContext: field.profileContext,
        admittedValues: field.admittedValues,
      })),
    };
  }

  private async readDocument(invoiceId: string, handlerMeta?: HandlerMeta) {
    const [document] = await this.getSupplierDocumentsService.main(
      { where: { purchaseInvoiceHeaderId: { eq: invoiceId } }, limit: 1 },
      undefined,
      handlerMeta,
    );
    const file = document?.file as {
      filename: string;
      mimetype: string;
      relativePathSegments: string[];
      containerName?: string;
      visibility?: 'public' | 'private';
    } | null;

    // Nothing a retry can find: the invoice has no stored document to read.
    if (!file) {
      throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
        `Purchase invoice ${invoiceId} has no stored document for step 2 to read.`,
      );
    }

    const content = await this.fileManager.readFile({
      filename: file.filename,
      relativePathSegments: file.relativePathSegments,
      containerName: file.containerName,
      visibility: file.visibility,
    });

    return { content, mediaType: file.mimetype };
  }

  /** The active definitions of the header and of the positions, with the options of the choice ones. */
  private async readCustomFields(): Promise<
    Map<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>
  > {
    const customFields = new Map<
      string,
      BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition
    >();

    for (const [scope, entityType] of [
      ['HEADER', ENTITY_TYPE.HEADER],
      ['LINE', ENTITY_TYPE.POSITION],
    ] as const) {
      for (const definition of await this.definitionReader.listActiveDefinitions(entityType)) {
        const type = VALUE_TYPE_OF_DEFINITION[definition.type] ?? VALUE_TYPE.UNSUPPORTED;
        const isChoice = type === VALUE_TYPE.SELECT || type === VALUE_TYPE.MULTISELECT;
        const options = isChoice
          ? (await this.definitionReader.listActiveOptions(definition.id)).map(({ id, code }) => ({
              id,
              code,
            }))
          : [];

        customFields.set(`${scope}:${definition.key}`, { type, options });
      }
    }

    return customFields;
  }

  private choicesOf(
    field: BusinessPartnerPortalExtractionStepTwoDecisionField,
    customFields: Map<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>,
  ): BusinessPartnerPortalExtractionStepTwoDecisionField['choices'] {
    if (field.origin !== CUSTOM) {
      return null;
    }

    const definition = customFields.get(
      `${field.scope === HEADER ? 'HEADER' : 'LINE'}:${field.code}`,
    );

    if (definition?.type === VALUE_TYPE.SELECT || definition?.type === VALUE_TYPE.MULTISELECT) {
      return {
        isMultiple: definition.type === VALUE_TYPE.MULTISELECT,
        codes: definition.options.map((option) => option.code),
      };
    }

    return null;
  }

  private valueTypeOf(
    field: BusinessPartnerPortalExtractionStepTwoDecisionField,
    customFields: Map<string, BusinessPartnerPortalExtractionStepTwoCustomFieldDefinition>,
  ): BusinessPartnerPortalExtractionStepTwoValueType {
    const scopeKey = field.scope === HEADER ? 'HEADER' : 'LINE';

    if (field.origin === CUSTOM) {
      return customFields.get(`${scopeKey}:${field.code}`)?.type ?? VALUE_TYPE.UNSUPPORTED;
    }

    return (
      BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_FIXED_VALUE_TYPES[scopeKey][field.code] ??
      VALUE_TYPE.UNSUPPORTED
    );
  }
}
