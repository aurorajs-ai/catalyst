/**
 * Default `business-partner-portal/payment-method` catalog: 17 payment methods (8 OUTGOING,
 * 9 INCOMING) for Spain, Portugal and Italy. Owner decision — see
 * `blueprint/business-partner-portal/CONTEXT.md` ("Catálogo por defecto de formas de pago") for
 * what it includes, what it deliberately leaves out, and why.
 *
 * Consumed exclusively by `BusinessPartnerPortalPaymentMethodCatalogSeeder`, which seeds this
 * catalog ONLY on an empty installation (no `PaymentMethod` row exists yet). `externalId` is
 * intentionally left empty everywhere: any ERP mapping is an installation-time decision.
 *
 * Every id below is a FIXED LITERAL, never generated at runtime (owner decision): `uuidv5` of
 * `businessPartnerPortal.paymentMethod.<code>` under this project's namespace
 * `3eb6ecd7-2f06-4d41-934c-3f813c96982a` — the same namespace and convention `fiscal.seed.ts`
 * and `fiscal-catalog-seed.data.ts` use. Computed once with a throwaway script (not a runtime
 * dependency of this file) and pasted here. `sort` is the position inside its direction group.
 */
import {
  BusinessPartnerPortalPaymentMethodDirectionEnum,
  BusinessPartnerPortalPaymentMethodTypeEnum,
} from '@api/graphql.js';

export interface BusinessPartnerPortalPaymentMethodCatalogSeed {
  id: string;
  code: string;
  name: string;
  description: string;
  type: BusinessPartnerPortalPaymentMethodTypeEnum;
  direction: BusinessPartnerPortalPaymentMethodDirectionEnum;
  isAccountNumberRequired: boolean;
  isRoutingInfoRequired: boolean;
  isRecurringSupported: boolean;
  sort: number;
}

export const BUSINESS_PARTNER_PORTAL_PAYMENT_METHOD_CATALOG: readonly BusinessPartnerPortalPaymentMethodCatalogSeed[] =
  [
    {
      id: '84d0b28f-34d3-5381-be57-a1bd309f23b0',
      code: 'SEPA_CREDIT_TRANSFER_OUT',
      name: 'SEPA credit transfer',
      description:
        'Payment to a supplier by SEPA credit transfer; the standard bank transfer in Spain, Portugal and Italy.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.ELECTRONIC,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 1,
    },
    {
      id: '5a93b00b-c895-5f0e-a8b1-9419efb2bbd1',
      code: 'INTERNATIONAL_WIRE_OUT',
      name: 'International wire transfer',
      description:
        'Payment to a supplier by international wire transfer; requires SWIFT routing information.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.WIRE,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: true,
      isRecurringSupported: false,
      sort: 2,
    },
    {
      id: '9bbbad1d-7ad6-5467-8172-ef43441fd4a4',
      code: 'CONFIRMING_OUT',
      name: 'Confirming',
      description:
        'Supplier payment managed by the bank under a confirming agreement; a Spain-only method.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.ELECTRONIC,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 3,
    },
    {
      id: '7c8e48d1-6874-521d-bdef-eddadd4ba874',
      code: 'SEPA_DIRECT_DEBIT_OUT',
      name: 'SEPA direct debit (charged by supplier)',
      description:
        'Supplier charges our bank account by SEPA direct debit, usually for recurring invoices.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.DIRECT_DEBIT,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: true,
      sort: 4,
    },
    {
      id: 'b20d78ed-9bad-5b58-9094-038c9b0c29ee',
      code: 'CHECK_OUT',
      name: 'Cheque / promissory note',
      description: 'Payment to a supplier by cheque or promissory note.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.CHECK,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 5,
    },
    {
      id: '596ca300-3136-527f-9338-e005971a97da',
      code: 'CARD_OUT',
      name: 'Corporate card',
      description: 'Payment to a supplier with a corporate card.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.CARD,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 6,
    },
    {
      id: 'da5ed0a1-5af2-58f2-ac7c-37f3c2ae5343',
      code: 'CASH_OUT',
      name: 'Cash',
      description: 'Payment to a supplier in cash.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.CASH,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 7,
    },
    {
      id: '47521a03-ed1f-5bec-8923-9b926d5e1ddd',
      code: 'PAYPAL_OUT',
      name: 'PayPal',
      description: 'Payment to a supplier through a PayPal account.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.DIGITAL_WALLET,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.OUTGOING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 8,
    },
    {
      id: '9da18db1-fc6b-5266-a776-22daff77c03a',
      code: 'SEPA_DIRECT_DEBIT_IN',
      name: 'SEPA direct debit',
      description:
        'We charge the customer bank account by SEPA direct debit, usually for recurring invoices.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.DIRECT_DEBIT,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: true,
      sort: 1,
    },
    {
      id: '61310c0b-771d-56a9-80c4-bc5e5cf06715',
      code: 'SEPA_CREDIT_TRANSFER_IN',
      name: 'SEPA credit transfer',
      description:
        'Customer pays us by SEPA credit transfer; the standard bank transfer in Spain, Portugal and Italy.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.ELECTRONIC,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 2,
    },
    {
      id: '55d01ac2-0365-5862-b941-a37064e1ec09',
      code: 'INTERNATIONAL_WIRE_IN',
      name: 'International wire transfer',
      description:
        'Customer pays us by international wire transfer; requires SWIFT routing information.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.WIRE,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: true,
      isRecurringSupported: false,
      sort: 3,
    },
    {
      id: '5c328417-a322-5229-92a5-b98d0348b29c',
      code: 'RIBA_IN',
      name: 'Ricevuta bancaria (RiBa)',
      description:
        'Bank collection order (ricevuta bancaria) presented to the customer bank; an Italy-only method.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.OTHER,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: true,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 4,
    },
    {
      id: 'ccc03ce5-16fc-5eaa-9aa0-8d75a3b9fe14',
      code: 'MULTIBANCO_IN',
      name: 'Multibanco reference',
      description:
        'Customer pays with a Multibanco entity and reference number; a Portugal-only method.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.ELECTRONIC,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 5,
    },
    {
      id: '2662d2f6-c09f-5939-b1bd-32311fb05921',
      code: 'CHECK_IN',
      name: 'Cheque / promissory note',
      description: 'Customer pays us by cheque or promissory note.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.CHECK,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 6,
    },
    {
      id: 'cce4da1c-1ce3-55a8-a2b6-9f7462ad7ce6',
      code: 'CASH_IN',
      name: 'Cash',
      description: 'Customer pays us in cash.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.CASH,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: false,
      sort: 7,
    },
    {
      id: '5bdc66d6-5619-53fb-a143-373abd2ab82d',
      code: 'PAYPAL_IN',
      name: 'PayPal',
      description: 'Customer pays us through a PayPal account.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.DIGITAL_WALLET,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: true,
      sort: 8,
    },
    {
      id: 'f2f2e6db-4fc8-5a2f-b26c-a077adc07a20',
      code: 'STRIPE_IN',
      name: 'Stripe',
      description: 'Payment gateway (card, SEPA debit and others) through which customers pay us.',
      type: BusinessPartnerPortalPaymentMethodTypeEnum.OTHER,
      direction: BusinessPartnerPortalPaymentMethodDirectionEnum.INCOMING,
      isAccountNumberRequired: false,
      isRoutingInfoRequired: false,
      isRecurringSupported: true,
      sort: 9,
    },
  ];
