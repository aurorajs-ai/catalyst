/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import {
  BusinessPartnerPortalHandlers,
  BusinessPartnerPortalRepositories,
  BusinessPartnerPortalServices,
} from '@app/business-partner-portal';
/* #region customizations */
// MANUALLY MAINTAINED (add-bpp-iam-provisioning, task 3.4) — registered
// directly here (HR-MODULES-001: no parallel module). Not part of the
// generated BusinessPartnerPortalServices array because it orchestrates
// cross-BC IAM provisioning (group 2/3 of this change), not a per-aggregate
// CRUD service.
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared';
// Application-level guard for the supplier-document ↔ purchase-invoice 1:1 link
// (DB UNIQUE index enforcer). Module-scoped shared service consumed by the
// supplier-document create + update handlers; registered here (not in the
// generated Services array) per HR-MODULES-001 (no parallel module).
import { BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService } from '@app/business-partner-portal/supplier-document/shared';
/* #endregion customizations */
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import {
  BusinessPartnerPortalBusinessPartnerApiControllers,
  BusinessPartnerPortalBusinessPartnerApiResolvers,
} from './business-partner';
import { BusinessPartnerPortalSeeder } from './business-partner-portal.seeder';
import {
  BusinessPartnerPortalPartnerContactApiControllers,
  BusinessPartnerPortalPartnerContactApiResolvers,
} from './partner-contact';
import {
  BusinessPartnerPortalPaymentCollectionModeApiControllers,
  BusinessPartnerPortalPaymentCollectionModeApiResolvers,
} from './payment-collection-mode';
import {
  BusinessPartnerPortalPaymentModeApiControllers,
  BusinessPartnerPortalPaymentModeApiResolvers,
} from './payment-mode';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
  BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
} from './purchase-invoice-header';
import {
  BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
  BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
} from './purchase-invoice-position';
import {
  BusinessPartnerPortalSalesInvoiceHeaderApiControllers,
  BusinessPartnerPortalSalesInvoiceHeaderApiResolvers,
} from './sales-invoice-header';
import {
  BusinessPartnerPortalSalesInvoicePositionApiControllers,
  BusinessPartnerPortalSalesInvoicePositionApiResolvers,
} from './sales-invoice-position';
import {
  BusinessPartnerPortalSupplierDocumentApiControllers,
  BusinessPartnerPortalSupplierDocumentApiResolvers,
} from './supplier-document';

@Module({
  imports: [SharedModule],
  controllers: [
    ...BusinessPartnerPortalPaymentModeApiControllers,
    ...BusinessPartnerPortalBusinessPartnerApiControllers,
    ...BusinessPartnerPortalPartnerContactApiControllers,
    ...BusinessPartnerPortalPaymentCollectionModeApiControllers,
    ...BusinessPartnerPortalSupplierDocumentApiControllers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiControllers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiControllers,
    ...BusinessPartnerPortalSalesInvoiceHeaderApiControllers,
    ...BusinessPartnerPortalSalesInvoicePositionApiControllers,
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
    ...BusinessPartnerPortalPaymentModeApiResolvers,
    ...BusinessPartnerPortalBusinessPartnerApiResolvers,
    ...BusinessPartnerPortalPartnerContactApiResolvers,
    ...BusinessPartnerPortalPaymentCollectionModeApiResolvers,
    ...BusinessPartnerPortalSupplierDocumentApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoiceHeaderApiResolvers,
    ...BusinessPartnerPortalPurchaseInvoicePositionApiResolvers,
    ...BusinessPartnerPortalSalesInvoiceHeaderApiResolvers,
    ...BusinessPartnerPortalSalesInvoicePositionApiResolvers,
  ],
})
export class BusinessPartnerPortalModule {}
