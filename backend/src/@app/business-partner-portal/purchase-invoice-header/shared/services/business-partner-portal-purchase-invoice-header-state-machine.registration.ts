/**
 * Boot registration of the purchase invoice lifecycle (PRD F9 and section 3).
 *
 * - The categories are the fixed vocabulary the code reasons on; the states and transitions of
 *   `initialConfiguration` are seeded once and belong to the client afterwards.
 * - The state says where the invoice is; the `issues` column says why. Only `PROCESSING` moves
 *   the invoice on the result of the checks.
 * - `ERROR` has two manual exits, to `EXTRACTED` and to `EXTENDING`, both picked by the reprocess
 *   operation: a failed send is retried by reprocessing the whole invoice, so the checks run again
 *   before it can reach `APPROVED`.
 * - No transition ships with roles: a manual one is fail-closed until an administrator assigns
 *   roles through the transition-role pivot.
 */
import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
  type IAutomationStateMachineRegistrar,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoiceHeader';

/** Column of the invoice that stores the state of its machine (declared, never inferred). */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD = 'stateId';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY = {
  ENTRY: 'ENTRY',
  REVIEW: 'REVIEW',
  WAITING: 'WAITING',
  READY_TO_SEND: 'READY_TO_SEND',
  SENT: 'SENT',
  ERROR: 'ERROR',
  ARCHIVED: 'ARCHIVED',
} as const;

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE = {
  RECEIVED: 'RECEIVED',
  EXTENDING: 'EXTENDING',
  EXTRACTED: 'EXTRACTED',
  PROCESSING: 'PROCESSING',
  IN_REVIEW: 'IN_REVIEW',
  BLOCKED: 'BLOCKED',
  APPROVED: 'APPROVED',
  SENT: 'SENT',
  ARCHIVED: 'ARCHIVED',
  ERROR: 'ERROR',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceHeaderCategoryCode =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY];

export type BusinessPartnerPortalPurchaseInvoiceHeaderStateCode =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE];

const CATEGORY = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

const declaration: AutomationStateMachineDeclaration = {
  entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  field: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
  label: 'Purchase invoices',
  categories: [
    { code: CATEGORY.ENTRY, label: 'Entry', sort: 1 },
    { code: CATEGORY.REVIEW, label: 'Review', sort: 2 },
    { code: CATEGORY.WAITING, label: 'Waiting', sort: 3 },
    { code: CATEGORY.READY_TO_SEND, label: 'Ready to send', sort: 4 },
    { code: CATEGORY.SENT, label: 'Sent', sort: 5 },
    { code: CATEGORY.ERROR, label: 'Error', sort: 6 },
    { code: CATEGORY.ARCHIVED, label: 'Archived', sort: 7 },
  ],
  minimumStates: [
    {
      code: STATE.RECEIVED,
      nameI18n: { es: 'Recibida', en: 'Received' },
      categoryCode: CATEGORY.ENTRY,
      isInitial: true,
      color: '#64748b',
      sort: 1,
    },
    {
      code: STATE.APPROVED,
      nameI18n: { es: 'Aprobada', en: 'Approved' },
      categoryCode: CATEGORY.READY_TO_SEND,
      color: '#16a34a',
      sort: 7,
    },
    {
      code: STATE.SENT,
      nameI18n: { es: 'Enviada', en: 'Sent' },
      categoryCode: CATEGORY.SENT,
      color: '#2563eb',
      sort: 8,
    },
    {
      code: STATE.ARCHIVED,
      nameI18n: { es: 'Archivada', en: 'Archived' },
      categoryCode: CATEGORY.ARCHIVED,
      color: '#475569',
      sort: 9,
    },
    {
      code: STATE.ERROR,
      nameI18n: { es: 'Error', en: 'Error' },
      categoryCode: CATEGORY.ERROR,
      color: '#dc2626',
      sort: 10,
    },
  ],
  initialConfiguration: {
    states: [
      {
        code: STATE.EXTENDING,
        nameI18n: { es: 'Ampliando', en: 'Extending' },
        categoryCode: CATEGORY.ENTRY,
        color: '#06b6d4',
        sort: 2,
      },
      {
        code: STATE.EXTRACTED,
        nameI18n: { es: 'Extraída', en: 'Extracted' },
        categoryCode: CATEGORY.ENTRY,
        color: '#0ea5e9',
        sort: 3,
      },
      {
        code: STATE.PROCESSING,
        nameI18n: { es: 'Procesando', en: 'Processing' },
        categoryCode: CATEGORY.ENTRY,
        color: '#6366f1',
        sort: 4,
      },
      {
        code: STATE.IN_REVIEW,
        nameI18n: { es: 'En revisión', en: 'In review' },
        categoryCode: CATEGORY.REVIEW,
        color: '#f59e0b',
        sort: 5,
      },
      {
        code: STATE.BLOCKED,
        nameI18n: { es: 'Bloqueada', en: 'Blocked' },
        categoryCode: CATEGORY.WAITING,
        color: '#eab308',
        sort: 6,
      },
    ],
    transitions: [
      { fromCode: STATE.RECEIVED, toCode: STATE.EXTENDING, isAutomatic: true },
      { fromCode: STATE.RECEIVED, toCode: STATE.EXTRACTED, isAutomatic: true },
      { fromCode: STATE.RECEIVED, toCode: STATE.IN_REVIEW, isAutomatic: true },
      { fromCode: STATE.RECEIVED, toCode: STATE.ERROR, isAutomatic: true },
      { fromCode: STATE.EXTENDING, toCode: STATE.EXTRACTED, isAutomatic: true },
      { fromCode: STATE.EXTENDING, toCode: STATE.IN_REVIEW, isAutomatic: true },
      { fromCode: STATE.EXTENDING, toCode: STATE.ERROR, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.PROCESSING, isAutomatic: true },
      { fromCode: STATE.PROCESSING, toCode: STATE.IN_REVIEW, isAutomatic: true },
      { fromCode: STATE.PROCESSING, toCode: STATE.BLOCKED, isAutomatic: true },
      { fromCode: STATE.PROCESSING, toCode: STATE.APPROVED, isAutomatic: true },
      { fromCode: STATE.PROCESSING, toCode: STATE.ERROR, isAutomatic: true },
      // The supplier master release returns an invoice waiting for a supplier to the flow: to step 2
      // when the profile of its supplier asks for it, to processing otherwise.
      { fromCode: STATE.IN_REVIEW, toCode: STATE.EXTRACTED, isAutomatic: true },
      { fromCode: STATE.IN_REVIEW, toCode: STATE.EXTENDING, isAutomatic: true },
      // Hold expiry (automatic) or manual release.
      { fromCode: STATE.BLOCKED, toCode: STATE.APPROVED, isAutomatic: true },
      { fromCode: STATE.APPROVED, toCode: STATE.SENT, isAutomatic: true },
      { fromCode: STATE.APPROVED, toCode: STATE.ERROR, isAutomatic: true },
      { fromCode: STATE.SENT, toCode: STATE.ARCHIVED, isAutomatic: true },
      // A person corrects the invoice and sends it back to be processed again.
      { fromCode: STATE.IN_REVIEW, toCode: STATE.EXTRACTED, isAutomatic: false },
      // Repeat a failed step 2 only.
      { fromCode: STATE.IN_REVIEW, toCode: STATE.EXTENDING, isAutomatic: false },
      // The exits of ERROR: the whole invoice is reprocessed, to step 2 when its supplier profile asks
      // for it (only the reprocess operation picks the target; the generic transition refuses
      // EXTENDING without EXTENDING_FAILED).
      { fromCode: STATE.ERROR, toCode: STATE.EXTRACTED, isAutomatic: false },
      { fromCode: STATE.ERROR, toCode: STATE.EXTENDING, isAutomatic: false },
      { fromCode: STATE.BLOCKED, toCode: STATE.APPROVED, isAutomatic: false },
    ],
  },
};

/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-051
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderStateMachineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_STATE_MACHINE_REGISTRAR)
    private readonly registrar: IAutomationStateMachineRegistrar,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.registrar.register(declaration);
  }
}
