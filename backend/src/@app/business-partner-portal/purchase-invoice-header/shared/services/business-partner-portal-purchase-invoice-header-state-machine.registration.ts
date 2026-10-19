/**
 * Boot registration of the purchase invoice lifecycle (PRD F9 and section 3).
 *
 * - The categories are the fixed vocabulary the code reasons on; the states and transitions of
 *   `initialConfiguration` are seeded once and belong to the client afterwards.
 * - `PENDING_APPROVAL` is reserved: configured, but no transition enters or leaves it, so nothing
 *   reaches it until the approval evolution adds its edges.
 * - `EXTENSION_IN_PROGRESS` and `EXTENSION_FAILED` are the step 2 pair: the first pass waits in the
 *   first while the model reads, and the exhausted attempts end in the second, which offers the two
 *   manual exits. Their sort follows the last state so the numbers stay unique: a machine that
 *   already exists cannot be renumbered, and a data migration adds them with these same values.
 * - No transition ships with roles: a manual one is fail-closed until an administrator assigns
 *   roles through the transition-role pivot.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-028
 */
import {
  AUTOMATION_STATE_MACHINE_REGISTRAR,
  type AutomationStateMachineDeclaration,
  type IAutomationStateMachineRegistrar,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoiceHeader';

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
  EXTRACTED: 'EXTRACTED',
  IN_REVIEW: 'IN_REVIEW',
  BLOCKED_WITHOUT_SUPPLIER: 'BLOCKED_WITHOUT_SUPPLIER',
  DUPLICATE: 'DUPLICATE',
  HELD: 'HELD',
  READY_TO_SEND: 'READY_TO_SEND',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  SENT_TO_SAP: 'SENT_TO_SAP',
  SEND_ERROR: 'SEND_ERROR',
  ARCHIVED: 'ARCHIVED',
  EXTENSION_IN_PROGRESS: 'EXTENSION_IN_PROGRESS',
  EXTENSION_FAILED: 'EXTENSION_FAILED',
} as const;

export type BusinessPartnerPortalPurchaseInvoiceHeaderCategoryCode =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY];

export type BusinessPartnerPortalPurchaseInvoiceHeaderStateCode =
  (typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE)[keyof typeof BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE];

const CATEGORY = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_CATEGORY;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

const declaration: AutomationStateMachineDeclaration = {
  entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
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
      name: 'Received',
      categoryCode: CATEGORY.ENTRY,
      isInitial: true,
      color: '#64748b',
      sort: 1,
    },
    {
      code: STATE.READY_TO_SEND,
      name: 'Ready to send',
      categoryCode: CATEGORY.READY_TO_SEND,
      color: '#16a34a',
      sort: 7,
    },
    {
      code: STATE.SENT_TO_SAP,
      name: 'Sent to SAP',
      categoryCode: CATEGORY.SENT,
      color: '#2563eb',
      sort: 9,
    },
    {
      code: STATE.SEND_ERROR,
      name: 'Send error',
      categoryCode: CATEGORY.ERROR,
      color: '#dc2626',
      sort: 10,
    },
    {
      code: STATE.ARCHIVED,
      name: 'Archived',
      categoryCode: CATEGORY.ARCHIVED,
      color: '#475569',
      sort: 11,
    },
  ],
  initialConfiguration: {
    states: [
      {
        code: STATE.EXTRACTED,
        name: 'Extracted',
        categoryCode: CATEGORY.ENTRY,
        color: '#0ea5e9',
        sort: 2,
      },
      {
        code: STATE.IN_REVIEW,
        name: 'In review',
        categoryCode: CATEGORY.REVIEW,
        color: '#f59e0b',
        sort: 3,
      },
      {
        code: STATE.BLOCKED_WITHOUT_SUPPLIER,
        name: 'Blocked - no supplier',
        categoryCode: CATEGORY.REVIEW,
        color: '#ea580c',
        sort: 4,
      },
      {
        code: STATE.DUPLICATE,
        name: 'Duplicate',
        categoryCode: CATEGORY.REVIEW,
        color: '#9333ea',
        sort: 5,
      },
      {
        code: STATE.HELD,
        name: 'Held',
        categoryCode: CATEGORY.WAITING,
        color: '#eab308',
        sort: 6,
      },
      {
        code: STATE.PENDING_APPROVAL,
        name: 'Pending approval',
        categoryCode: CATEGORY.WAITING,
        color: '#a3a3a3',
        sort: 8,
      },
      {
        code: STATE.EXTENSION_IN_PROGRESS,
        name: 'Extension in progress',
        categoryCode: CATEGORY.ENTRY,
        color: '#06b6d4',
        sort: 12,
      },
      {
        code: STATE.EXTENSION_FAILED,
        name: 'Extension failed',
        categoryCode: CATEGORY.REVIEW,
        color: '#e11d48',
        sort: 13,
      },
    ],
    transitions: [
      { fromCode: STATE.RECEIVED, toCode: STATE.EXTRACTED, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.IN_REVIEW, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.BLOCKED_WITHOUT_SUPPLIER, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.DUPLICATE, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.HELD, isAutomatic: true },
      { fromCode: STATE.EXTRACTED, toCode: STATE.READY_TO_SEND, isAutomatic: true },
      // A manual correction sends the invoice back to be evaluated again.
      { fromCode: STATE.IN_REVIEW, toCode: STATE.EXTRACTED, isAutomatic: false },
      { fromCode: STATE.BLOCKED_WITHOUT_SUPPLIER, toCode: STATE.EXTRACTED, isAutomatic: false },
      // The SAP supplier sync releases the invoice with no account.
      { fromCode: STATE.BLOCKED_WITHOUT_SUPPLIER, toCode: STATE.EXTRACTED, isAutomatic: true },
      // Forcing a duplicate through.
      { fromCode: STATE.DUPLICATE, toCode: STATE.EXTRACTED, isAutomatic: false },
      // Hold expiry (automatic) or manual release.
      { fromCode: STATE.HELD, toCode: STATE.READY_TO_SEND, isAutomatic: true },
      { fromCode: STATE.HELD, toCode: STATE.READY_TO_SEND, isAutomatic: false },
      { fromCode: STATE.READY_TO_SEND, toCode: STATE.SENT_TO_SAP, isAutomatic: true },
      { fromCode: STATE.READY_TO_SEND, toCode: STATE.SEND_ERROR, isAutomatic: true },
      { fromCode: STATE.SEND_ERROR, toCode: STATE.READY_TO_SEND, isAutomatic: false },
      { fromCode: STATE.SEND_ERROR, toCode: STATE.READY_TO_SEND, isAutomatic: true },
      { fromCode: STATE.SENT_TO_SAP, toCode: STATE.ARCHIVED, isAutomatic: true },
      // Step 2: pause while the model reads, resume, or end in review when the attempts run out.
      { fromCode: STATE.EXTRACTED, toCode: STATE.EXTENSION_IN_PROGRESS, isAutomatic: true },
      { fromCode: STATE.EXTENSION_IN_PROGRESS, toCode: STATE.EXTRACTED, isAutomatic: true },
      { fromCode: STATE.EXTENSION_IN_PROGRESS, toCode: STATE.EXTENSION_FAILED, isAutomatic: true },
      // The two exclusive exits of a failed step 2: repeat only step 2, or correct and re-identify.
      { fromCode: STATE.EXTENSION_FAILED, toCode: STATE.EXTENSION_IN_PROGRESS, isAutomatic: false },
      { fromCode: STATE.EXTENSION_FAILED, toCode: STATE.EXTRACTED, isAutomatic: false },
    ],
  },
};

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
