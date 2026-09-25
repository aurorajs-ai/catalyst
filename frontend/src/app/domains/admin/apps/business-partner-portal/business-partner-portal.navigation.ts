/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import type { NavItem } from '../../layout/sidebar/types';

export const businessPartnerPortalNavigation: NavItem[] = [
  {
    title: 'BusinessPartnerPortal',
    translation: 'navigation.BusinessPartnerPortal',
    url: '/business-partner-portal',
    icon: 'lucideBuilding2',
    permission: 'businessPartnerPortal.access',
    items: [
      {
        title: 'BusinessPartners',
        translation: 'navigation.BusinessPartners',
        url: '/business-partner-portal/business-partner',
        icon: 'lucideBuilding2',
        permission: 'businessPartnerPortal.businessPartner.access',
      },
      {
        title: 'SupplierDocuments',
        translation: 'navigation.SupplierDocuments',
        url: '/business-partner-portal/supplier-document',
        icon: 'lucideCloudUpload',
        permission: 'businessPartnerPortal.supplierDocument.access',
      },
      {
        title: 'PurchaseInvoiceHeaders',
        translation: 'navigation.PurchaseInvoiceHeaders',
        url: '/business-partner-portal/purchase-invoice-header',
        icon: 'lucideReceipt',
        permission: 'businessPartnerPortal.purchaseInvoiceHeader.access',
      },
      {
        title: 'SalesInvoiceHeaders',
        translation: 'navigation.SalesInvoiceHeaders',
        url: '/business-partner-portal/sales-invoice-header',
        icon: 'lucideFileText',
        permission: 'businessPartnerPortal.salesInvoiceHeader.access',
      },
      {
        title: 'PartnerContacts',
        translation: 'navigation.PartnerContacts',
        url: '/business-partner-portal/partner-contact',
        icon: 'lucideContact',
        permission: 'businessPartnerPortal.partnerContact.access',
      },
      {
        title: 'PaymentCollectionModes',
        translation: 'navigation.PaymentCollectionModes',
        url: '/business-partner-portal/payment-collection-mode',
        icon: 'lucideLandmark',
        permission: 'businessPartnerPortal.paymentCollectionMode.access',
      },
      {
        title: 'PaymentModes',
        translation: 'navigation.PaymentModes',
        url: '/business-partner-portal/payment-mode',
        icon: 'lucideCreditCard',
        permission: 'businessPartnerPortal.paymentMode.access',
      },
      {
        title: 'PurchaseInvoicePositions',
        translation: 'navigation.PurchaseInvoicePositions',
        url: '/business-partner-portal/purchase-invoice-position',
        icon: 'lucideList',
        permission: 'businessPartnerPortal.purchaseInvoicePosition.access',
      },
      {
        title: 'SalesInvoicePositions',
        translation: 'navigation.SalesInvoicePositions',
        url: '/business-partner-portal/sales-invoice-position',
        icon: 'lucideListOrdered',
        permission: 'businessPartnerPortal.salesInvoicePosition.access',
      },
      {
        title: 'LegalEntities',
        translation: 'navigation.LegalEntities',
        url: '/business-partner-portal/legal-entity',
        icon: 'lucideLandmark',
        permission: 'businessPartnerPortal.legalEntity.access',
      },
      {
        title: 'OperationTypes',
        translation: 'navigation.OperationTypes',
        url: '/business-partner-portal/operation-type',
        icon: 'lucideGlobe',
        permission: 'businessPartnerPortal.operationType.access',
      },
      {
        title: 'LegalEntityContacts',
        translation: 'navigation.LegalEntityContacts',
        url: '/business-partner-portal/legal-entity-contact',
        icon: 'lucideContact',
        permission: 'businessPartnerPortal.legalEntityContact.access',
      },
    ],
  },
];
