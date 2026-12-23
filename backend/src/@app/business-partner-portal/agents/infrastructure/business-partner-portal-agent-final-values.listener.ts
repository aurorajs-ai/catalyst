// Leaf paths: the barrels of the invoice services close the require cycle documented in
// shared/purchase-invoice-extraction/index.ts.
import {
  businessPartnerPortalToStepOneFinalValues,
  businessPartnerPortalToStepTwoFinalValues,
  type BusinessPartnerPortalAcceptedInvoice,
} from '@app/business-partner-portal/agents/shared/functions/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_APPROVED_EVENT,
  type BusinessPartnerPortalPurchaseInvoiceApprovedEvent,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-approved.event.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService } from '@app/business-partner-portal/purchase-invoice-position-tax/application/get/business-partner-portal-get-purchase-invoice-position-taxes.service.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/application/get/business-partner-portal-get-purchase-invoice-tax-breakdowns.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceExtractedData } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-map-invoice-ocr-result-to-purchase-invoice.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE as ENTITY_TYPES } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import {
  TOOLS_AGENT_RUNNER,
  ToolsAgentRunError,
  type IToolsAgentRunner,
  type ToolsAgentDefinition,
  type ToolsAgentValues,
} from '@bridges/tools/agent/index.js';
import {
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  type IToolsCustomFieldDefinitionReader,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT } from '../invoice-fields.agent.js';
import { BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT } from '../invoice-review.agent.js';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
  type BusinessPartnerPortalInvoiceStepOneAgentOutput,
} from '../invoice-step-one.agent.js';

const STEP_TWO_AGENTS = [
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
];

interface RunValues {
  definition: ToolsAgentDefinition<unknown, unknown>;
  runId: string;
  values: unknown;
}

/**
 * Sends the values accepted in an approved invoice as the expected answer of the runs that read it,
 * so that what a person corrected becomes a correction of the run. A failure is only logged: the
 * invoice stays approved. No value of an invoice reaches a log.
 */
@Injectable()
export class BusinessPartnerPortalAgentFinalValuesListener {
  private readonly logger = new Logger(BusinessPartnerPortalAgentFinalValuesListener.name);

  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly getPositionTaxesService: BusinessPartnerPortalGetPurchaseInvoicePositionTaxesService,
    private readonly getBreakdownsService: BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsService,
    private readonly findSupplierDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IToolsCustomFieldDefinitionReader,
    @Inject(TOOLS_AGENT_RUNNER) private readonly agentRunner: IToolsAgentRunner,
  ) {}

  @OnEvent(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_APPROVED_EVENT)
  async onApproved({ invoiceId }: BusinessPartnerPortalPurchaseInvoiceApprovedEvent) {
    let runs: RunValues[];
    try {
      runs = await this.toRunValues(invoiceId);
    } catch (error) {
      this.logger.warn(
        `The final values of an approved invoice were not recorded: ${errorName(error)}`,
      );
      return;
    }

    for (const { definition, runId, values } of runs) {
      try {
        await this.agentRunner.recordFinal(definition, runId, values as ToolsAgentValues<unknown>);
      } catch (error) {
        // A person is classifying the differences of an earlier approval: they stay as they are.
        if (error instanceof ToolsAgentRunError && error.code === 'RUN_ALREADY_REVIEWED') continue;
        this.logger.warn(
          `The final values of a run of the agent ${definition.code} were not recorded: ${errorName(error)}`,
        );
      }
    }
  }

  private async toRunValues(invoiceId: string): Promise<RunValues[]> {
    const header = await this.findInvoiceService.main(invoiceId);
    const snapshot = header.extractedData as
      BusinessPartnerPortalPurchaseInvoiceExtractedData | null | undefined;
    const readings = (snapshot?.readings ?? []).filter((reading) => 'runId' in reading);
    if (!snapshot || readings.length === 0) return [];

    const invoice = await this.readInvoice(invoiceId, header);
    const runs: RunValues[] = [];

    for (const { agent, runId } of readings) {
      if (agent === BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT.code) {
        const document = await this.findSupplierDocumentService.main({
          where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
        });
        const answer = document?.ocrData as
          BusinessPartnerPortalInvoiceStepOneAgentOutput | null | undefined;
        if (!answer) continue;

        runs.push({
          definition: BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT,
          runId,
          values: businessPartnerPortalToStepOneFinalValues({ answer, snapshot, invoice }),
        });
        continue;
      }

      const definition = STEP_TWO_AGENTS.find(({ code }) => code === agent);
      if (!definition) continue;
      const values = businessPartnerPortalToStepTwoFinalValues({
        snapshot,
        invoice,
        customFieldKeys: await this.readCustomFieldKeys(),
      });
      if (values) runs.push({ definition, runId, values });
    }

    return runs;
  }

  private async readInvoice(
    invoiceId: string,
    header: object,
  ): Promise<BusinessPartnerPortalAcceptedInvoice> {
    const byInvoice = { purchaseInvoiceHeaderId: { eq: invoiceId } };
    const positions = await this.getPositionsService.main({
      where: byInvoice,
      order: [{ field: 'positionNumber', dir: 'asc' }],
    });
    const taxes =
      positions.length > 0
        ? await this.getPositionTaxesService.main({
            where: { purchaseInvoicePositionId: { in: positions.map(({ id }) => id) } },
          })
        : [];
    const taxBreakdowns = await this.getBreakdownsService.main({
      where: byInvoice,
      order: [{ field: 'rowId', dir: 'asc' }],
    });

    return {
      header: { ...header },
      positions: positions.map((position) => ({
        ...position,
        taxes: taxes.filter((tax) => tax.purchaseInvoicePositionId === position.id),
      })),
      taxBreakdowns: taxBreakdowns.map((breakdown) => ({ ...breakdown })),
    };
  }

  private async readCustomFieldKeys() {
    const definitions = [
      ...(await this.definitionReader.listActiveDefinitions(ENTITY_TYPES.HEADER)),
      ...(await this.definitionReader.listActiveDefinitions(ENTITY_TYPES.POSITION)),
    ];

    return {
      all: definitions.map(({ key }) => key),
      encrypted: definitions.filter(({ type }) => type === 'ENCRYPTED').map(({ key }) => key),
    };
  }
}

function errorName(error: unknown): string {
  return error instanceof Error ? error.name : 'unknown error';
}
