/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import {
  BusinessPartnerPortalHandlers,
  BusinessPartnerPortalRepositories,
  BusinessPartnerPortalServices,
} from '@app/business-partner-portal';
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
