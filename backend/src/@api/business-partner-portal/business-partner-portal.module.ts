/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import {
  BusinessPartnerPortalHandlers,
  BusinessPartnerPortalRepositories,
  BusinessPartnerPortalServices,
} from '@app/business-partner-portal/index.js';
/* #region customizations */
// MANUALLY MAINTAINED (add-bpp-iam-provisioning, task 3.4) — registered
// directly here (HR-MODULES-001: no parallel module). Not part of the
// generated BusinessPartnerPortalServices array because it orchestrates
// cross-BC IAM provisioning (group 2/3 of this change), not a per-aggregate
// CRUD service.
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/index.js';
// Application-level guard for the supplier-document ↔ purchase-invoice 1:1 link
// (DB UNIQUE index enforcer). Module-scoped shared service consumed by the
// supplier-document create + update handlers; registered here (not in the
// generated Services array) per HR-MODULES-001 (no parallel module).
import { BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService } from '@app/business-partner-portal/supplier-document/shared/index.js';
/* #endregion customizations */
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityApiControllers,
  BusinessPartnerPortalBusinessPartnerLegalEntityApiResolvers,
} from './business-partner-legal-entity/index.js';
import { BusinessPartnerPortalSeeder } from './business-partner-portal.seeder.js';
import {
  BusinessPartnerPortalBusinessPartnerApiControllers,
  BusinessPartnerPortalBusinessPartnerApiResolvers,
} from './business-partner/index.js';
import {
  BusinessPartnerPortalLegalEntityContactApiControllers,
  BusinessPartnerPortalLegalEntityContactApiResolvers,
} from './legal-entity-contact/index.js';
import {
  BusinessPartnerPortalLegalEntityApiControllers,
  BusinessPartnerPortalLegalEntityApiResolvers,
} from './legal-entity/index.js';
import {
  BusinessPartnerPortalPartnerContactApiControllers,
  BusinessPartnerPortalPartnerContactApiResolvers,
} from './partner-contact/index.js';
import {
  BusinessPartnerPortalPartnerPaymentMethodApiControllers,
  BusinessPartnerPortalPartnerPaymentMethodApiResolvers,
} from './partner-payment-method/index.js';
import {
  BusinessPartnerPortalPaymentMethodApiControllers,
  BusinessPartnerPortalPaymentMethodApiResolvers,
} from './payment-method/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
  BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
} from './purchase-invoice-header/index.js';
import {
  BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
  BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
} from './purchase-invoice-position/index.js';
import {
  BusinessPartnerPortalSalesInvoiceHeaderApiControllers,
  BusinessPartnerPortalSalesInvoiceHeaderApiResolvers,
} from './sales-invoice-header/index.js';
import {
  BusinessPartnerPortalSalesInvoicePositionApiControllers,
  BusinessPartnerPortalSalesInvoicePositionApiResolvers,
} from './sales-invoice-position/index.js';
import {
  BusinessPartnerPortalSupplierDocumentApiControllers,
  BusinessPartnerPortalSupplierDocumentApiResolvers,
} from './supplier-document/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...BusinessPartnerPortalBusinessPartnerApiControllers,
    ...BusinessPartnerPortalPartnerContactApiControllers,
    ...BusinessPartnerPortalSupplierDocumentApiControllers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
    ...BusinessPartnerPortalSalesInvoiceHeaderApiControllers,
    ...BusinessPartnerPortalSalesInvoicePositionApiControllers,
    ...BusinessPartnerPortalLegalEntityApiControllers,
    ...BusinessPartnerPortalBusinessPartnerLegalEntityApiControllers,
    ...BusinessPartnerPortalLegalEntityContactApiControllers,
    ...BusinessPartnerPortalPaymentMethodApiControllers,
    ...BusinessPartnerPortalPartnerPaymentMethodApiControllers,
  ],
  providers: [
    BusinessPartnerPortalSeeder,
    /* #region customizations */
    BusinessPartnerPortalIamProvisioningService,
    BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
    /* #endregion customizations */
    ...BusinessPartnerPortalHandlers,
    ...BusinessPartnerPortalServices,
    ...BusinessPartnerPortalRepositories,
    ...BusinessPartnerPortalBusinessPartnerApiResolvers,
    ...BusinessPartnerPortalPartnerContactApiResolvers,
    ...BusinessPartnerPortalSupplierDocumentApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
    ...BusinessPartnerPortalSalesInvoiceHeaderApiResolvers,
    ...BusinessPartnerPortalSalesInvoicePositionApiResolvers,
    ...BusinessPartnerPortalLegalEntityApiResolvers,
    ...BusinessPartnerPortalBusinessPartnerLegalEntityApiResolvers,
    ...BusinessPartnerPortalLegalEntityContactApiResolvers,
    ...BusinessPartnerPortalPaymentMethodApiResolvers,
    ...BusinessPartnerPortalPartnerPaymentMethodApiResolvers,
  ],
})
export class BusinessPartnerPortalModule {}
