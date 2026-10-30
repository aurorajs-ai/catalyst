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
        title: 'PurchaseInvoiceHeaders',
        translation: 'navigation.PurchaseInvoiceHeaders',
        url: '/business-partner-portal/purchase-invoice-header',
        icon: 'lucideReceipt',
        permission: 'businessPartnerPortal.purchaseInvoiceHeader.access',
      },
      {
        title: 'SupplierDocuments',
        translation: 'navigation.SupplierDocuments',
        url: '/business-partner-portal/supplier-document',
        icon: 'lucideCloudUpload',
        permission: 'businessPartnerPortal.supplierDocument.access',
      },
      {
        title: 'LegalEntityContacts',
        translation: 'navigation.LegalEntityContacts',
        url: '/business-partner-portal/legal-entity-contact',
        icon: 'lucideContact',
        permission: 'businessPartnerPortal.legalEntityContact.access',
      },
      {
        title: 'PartnerPaymentMethods',
        translation: 'navigation.PartnerPaymentMethods',
        url: '/business-partner-portal/partner-payment-method',
        icon: 'lucideLandmark',
        permission: 'businessPartnerPortal.partnerPaymentMethod.access',
      },
      {
        title: 'Extraction',
        translation: 'navigation.Extraction',
        url: '/business-partner-portal/extraction',
        icon: 'lucideScanText',
        permission: 'businessPartnerPortal.extraction.access',
        items: [
          {
            title: 'ExtractionFields',
            translation: 'navigation.ExtractionFields',
            url: '/business-partner-portal/extraction-field',
            icon: 'lucideBookText',
            permission: 'businessPartnerPortal.extractionField.access',
          },
          {
            title: 'ExtractionTemplateFields',
            translation: 'navigation.ExtractionTemplateFields',
            url: '/business-partner-portal/extraction-template-field',
            icon: 'lucideListChecks',
            permission: 'businessPartnerPortal.extractionTemplateField.access',
          },
        ],
      },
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
          {
            title: 'PaymentMethods',
            translation: 'navigation.PaymentMethods',
            url: '/business-partner-portal/payment-method',
            icon: 'lucideCreditCard',
            permission: 'businessPartnerPortal.paymentMethod.access',
          },
        ],
      },
    ],
  },
];
