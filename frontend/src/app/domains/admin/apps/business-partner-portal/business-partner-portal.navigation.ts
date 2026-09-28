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
        title: 'Master',
        translation: 'navigation.Master',
        url: '/business-partner-portal/master',
        icon: 'lucideSettings',
        permission: 'businessPartnerPortal.master.access',
        items: [
          {
            title: 'BusinessPartners',
            translation: 'navigation.BusinessPartners',
            url: '/business-partner-portal/business-partner',
            icon: 'lucideBuilding2',
            permission: 'businessPartnerPortal.businessPartner.access',
          },
          {
            title: 'LegalEntities',
            translation: 'navigation.LegalEntities',
            url: '/business-partner-portal/legal-entity',
            icon: 'lucideLandmark',
            permission: 'businessPartnerPortal.legalEntity.access',
          },
        ],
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
        title: 'LegalEntityContacts',
        translation: 'navigation.LegalEntityContacts',
        url: '/business-partner-portal/legal-entity-contact',
        icon: 'lucideContact',
        permission: 'businessPartnerPortal.legalEntityContact.access',
      },
      {
        title: 'Taxes',
        translation: 'navigation.Taxes',
        url: '/business-partner-portal/tax',
        icon: 'lucidePercent',
        permission: 'businessPartnerPortal.tax.access',
      },
      {
        title: 'FiscalPositions',
        translation: 'navigation.FiscalPositions',
        url: '/business-partner-portal/fiscal-position',
        icon: 'lucideGlobe',
        permission: 'businessPartnerPortal.fiscalPosition.access',
      },
      {
        title: 'TaxGroups',
        translation: 'navigation.TaxGroups',
        url: '/business-partner-portal/tax-group',
        icon: 'lucideLayers',
        permission: 'businessPartnerPortal.taxGroup.access',
      },
    ],
  },
];
