/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal
 */
import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';

export const boundedContexts = [
  {
    id: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    name: 'Business Partner Portal',
    root: 'business-partner-portal',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'bbe7e6a1-2943-52be-a722-85f2314458e4',
    name: 'businessPartnerPortal.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },

  /* #region businessPartnerPortal.paymentMode */
  {
    id: '7a9d012c-7f31-56a3-917e-25a70d08bb30',
    name: 'businessPartnerPortal.paymentMode.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ca90a421-772a-57ac-af20-b9fd4ed7d1da',
    name: 'businessPartnerPortal.paymentMode.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '37d131ef-7317-5b59-b644-12eac41d8281',
    name: 'businessPartnerPortal.paymentMode.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'bd39682b-fd98-5671-abfe-64e8efc79462',
    name: 'businessPartnerPortal.paymentMode.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '2a5ec013-7244-5454-beca-f282ccd2dcb2',
    name: 'businessPartnerPortal.paymentMode.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'da4445cb-5f5d-57f2-8505-9ac299d0da78',
    name: 'businessPartnerPortal.paymentMode.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.paymentMode */

  /* #region businessPartnerPortal.businessPartner */
  {
    id: '0da6002f-3b6d-5d63-a156-1bfb86e76c23',
    name: 'businessPartnerPortal.businessPartner.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fec4ba53-4a16-5fc5-b20e-fd432ca37f6c',
    name: 'businessPartnerPortal.businessPartner.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'f863894b-c53e-5627-bfca-33aedb2ad3c1',
    name: 'businessPartnerPortal.businessPartner.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '91eece8c-9d8c-59ce-af06-f12d00e515c0',
    name: 'businessPartnerPortal.businessPartner.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'df2cd56a-2c84-583e-9cbb-bd2de6f258df',
    name: 'businessPartnerPortal.businessPartner.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fee38eed-c2e9-5716-9d20-4bd3c24a2f5c',
    name: 'businessPartnerPortal.businessPartner.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.businessPartner */

  /* #region businessPartnerPortal.partnerContact */
  {
    id: '462f2612-abf3-5c2a-a36b-cfcacacdce14',
    name: 'businessPartnerPortal.partnerContact.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '68a1b5c5-c64b-55ce-9cc2-b7e58b16d945',
    name: 'businessPartnerPortal.partnerContact.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ce0b9dd6-ab82-55ba-8b5c-45e652eaa3c8',
    name: 'businessPartnerPortal.partnerContact.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1767bdb0-cbf2-5785-813e-75643ba63294',
    name: 'businessPartnerPortal.partnerContact.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '24188c85-bf39-53a3-8463-779ff0430038',
    name: 'businessPartnerPortal.partnerContact.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '2b4c39d1-d823-57f1-8cfe-7d228c034dfd',
    name: 'businessPartnerPortal.partnerContact.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.partnerContact */

  /* #region businessPartnerPortal.paymentCollectionMode */
  {
    id: '3ec80f0d-ea46-5000-8c16-cbe882646f13',
    name: 'businessPartnerPortal.paymentCollectionMode.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '46e1b478-0530-56e9-a1c6-b3769d076655',
    name: 'businessPartnerPortal.paymentCollectionMode.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '41cb246f-b932-5a8d-acc3-12725b4784d3',
    name: 'businessPartnerPortal.paymentCollectionMode.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '01d165e1-eabd-5ee6-a46b-fba5ac3d3cf2',
    name: 'businessPartnerPortal.paymentCollectionMode.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'a88d36ff-20fa-50f7-9df0-1552997c90c4',
    name: 'businessPartnerPortal.paymentCollectionMode.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1b943559-6c2a-53af-b223-b9df0bee10ab',
    name: 'businessPartnerPortal.paymentCollectionMode.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.paymentCollectionMode */

  /* #region businessPartnerPortal.supplierDocument */
  {
    id: 'e7d70537-52af-5ff6-9816-9136a4e4c448',
    name: 'businessPartnerPortal.supplierDocument.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '664e8b55-081b-5629-a528-f45d7159e492',
    name: 'businessPartnerPortal.supplierDocument.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'df6b7f08-0ed1-5b33-b499-f01fff6b3219',
    name: 'businessPartnerPortal.supplierDocument.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '12597a6e-e0d2-53b7-a54a-3e2bc60a6e59',
    name: 'businessPartnerPortal.supplierDocument.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ba1522bb-a2cb-5f34-a4c9-82f10ec9271b',
    name: 'businessPartnerPortal.supplierDocument.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'bb23a1e3-af68-5deb-9f04-2970a55c718d',
    name: 'businessPartnerPortal.supplierDocument.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.supplierDocument */

  /* #region businessPartnerPortal.purchaseInvoiceHeader */
  {
    id: '9240206a-676d-5e6a-b4ee-2d8b57a5cfad',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '3f252927-72e6-5ea2-a2d1-e62b1dd45899',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '23d4f0f0-d77e-5166-bb20-0aa9b6f2a856',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b3767a5c-bb5b-55ce-92fd-a63ad708962f',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c2733154-9e22-50b0-8806-34d8f7cbbc06',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b95077a3-9a18-5e8e-8e4f-eec339094096',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.purchaseInvoiceHeader */

  /* #region businessPartnerPortal.purchaseInvoicePosition */
  {
    id: 'f4256fac-c92d-56cf-9758-c7afd4524990',
    name: 'businessPartnerPortal.purchaseInvoicePosition.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b1e480d7-6aba-50f9-9240-a1cdef44c3da',
    name: 'businessPartnerPortal.purchaseInvoicePosition.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1cbbe30d-45fd-5683-835a-bdf0bfa6d80a',
    name: 'businessPartnerPortal.purchaseInvoicePosition.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '0a2c34b8-389d-5ee1-8f5f-d09d3fb51714',
    name: 'businessPartnerPortal.purchaseInvoicePosition.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c162a907-51a4-5060-9474-9547aa084708',
    name: 'businessPartnerPortal.purchaseInvoicePosition.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '0d91e7a9-9ebe-5dbf-ba8f-7b90d126d806',
    name: 'businessPartnerPortal.purchaseInvoicePosition.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.purchaseInvoicePosition */

  /* #region businessPartnerPortal.salesInvoiceHeader */
  {
    id: '967ebc71-6156-5c28-8d4f-2f202ddad5d1',
    name: 'businessPartnerPortal.salesInvoiceHeader.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '883fe836-e423-5e7d-a8bc-4844e175d50c',
    name: 'businessPartnerPortal.salesInvoiceHeader.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'f8a74df5-4a18-5c31-9f92-d050ae715974',
    name: 'businessPartnerPortal.salesInvoiceHeader.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '0199a30f-3b60-5720-b8d7-79359583d983',
    name: 'businessPartnerPortal.salesInvoiceHeader.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '11661a6b-70cb-5fd8-9311-99568ecb345b',
    name: 'businessPartnerPortal.salesInvoiceHeader.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '08967a03-c82b-57b8-bd1e-2ea086a4d27e',
    name: 'businessPartnerPortal.salesInvoiceHeader.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.salesInvoiceHeader */

  /* #region businessPartnerPortal.salesInvoicePosition */
  {
    id: '6107b841-65da-5d09-85ce-bc34363084af',
    name: 'businessPartnerPortal.salesInvoicePosition.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1becf895-e24f-5594-895b-0802059f9599',
    name: 'businessPartnerPortal.salesInvoicePosition.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8f9c8d3c-4a8c-59fc-a27c-c007742dca85',
    name: 'businessPartnerPortal.salesInvoicePosition.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ce2b7868-0fb5-57cf-b67f-16c13c00af3a',
    name: 'businessPartnerPortal.salesInvoicePosition.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1a99937f-7992-5763-a0b9-4a0c1a641331',
    name: 'businessPartnerPortal.salesInvoicePosition.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '2e6c6547-783f-566e-a0a5-2543bf51518c',
    name: 'businessPartnerPortal.salesInvoicePosition.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.salesInvoicePosition */

  /* #region businessPartnerPortal.legalEntity */
  {
    id: '4e5c00e2-1565-5e72-82fb-cdc24d87c8ab',
    name: 'businessPartnerPortal.legalEntity.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '09b23811-a5db-5710-95f2-d1b7d82efc67',
    name: 'businessPartnerPortal.legalEntity.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8008ea05-6a9c-55ba-9501-f30c12749863',
    name: 'businessPartnerPortal.legalEntity.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c55c35a0-4211-51a9-8e5f-abf75c63fae0',
    name: 'businessPartnerPortal.legalEntity.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'aa56e74c-88da-5a69-adfe-eec53f084c3e',
    name: 'businessPartnerPortal.legalEntity.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '918b7d41-c24a-5f92-9df3-51559f43fae2',
    name: 'businessPartnerPortal.legalEntity.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.legalEntity */

  /* #region businessPartnerPortal.businessPartnerLegalEntity */
  {
    id: 'bf4546c9-38d2-51a1-bc5c-c592aae6ac7e',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'deccfec9-5355-59b9-8fdf-1c07f53da01f',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'adf49549-fd40-5f8a-8a21-62af6b4dd123',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '04ccde40-90be-58b7-bcf0-9a5efbb27ef6',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '6859f1b5-999d-583e-9038-fc57d9572fe7',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fb562a7c-3f45-5c36-9c21-916e424ac303',
    name: 'businessPartnerPortal.businessPartnerLegalEntity.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.businessPartnerLegalEntity */

  /* #region businessPartnerPortal.legalEntityContact */
  {
    id: '661dc7f1-1d66-5c56-87b8-6d3d1575795e',
    name: 'businessPartnerPortal.legalEntityContact.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'eb5b7e43-a074-5042-8a52-382c48d869c6',
    name: 'businessPartnerPortal.legalEntityContact.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '03480a2f-d8c6-535e-a561-8f6e029f4d4a',
    name: 'businessPartnerPortal.legalEntityContact.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '4f943a21-ed60-58e5-8994-8f98269253b1',
    name: 'businessPartnerPortal.legalEntityContact.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ef585c91-cc95-5ea5-9cdf-c2803d8c4278',
    name: 'businessPartnerPortal.legalEntityContact.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '006a2d36-118a-59ae-ae3c-77a7cee4f41f',
    name: 'businessPartnerPortal.legalEntityContact.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.legalEntityContact */

  // #region AI customizations — permiso de la superficie de navegación hand-written:
  // grupo "Maestros" del menú (no corresponde a ningún módulo del YAML).
  /* #region businessPartnerPortal.master */
  {
    id: '0d21b7c3-76e3-4da4-add6-85eccad7ded9',
    name: 'businessPartnerPortal.master.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.master */
  // #endregion AI customizations

  /* #region businessPartnerPortal.tax */
  {
    id: '121c2a20-e4f1-5d4b-93e0-da7880588169',
    name: 'businessPartnerPortal.tax.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '576c168e-457a-5b63-990d-23575f57a56d',
    name: 'businessPartnerPortal.tax.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fefbeb61-6675-5a7c-9c25-eb47d146c0ee',
    name: 'businessPartnerPortal.tax.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'a519acfd-b26d-5230-81ee-cdfff48086bc',
    name: 'businessPartnerPortal.tax.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'e414a88e-273b-5011-bfda-28795d6f4422',
    name: 'businessPartnerPortal.tax.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ef0cffb2-338f-5d32-a727-ebc85e11421e',
    name: 'businessPartnerPortal.tax.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.tax */

  /* #region businessPartnerPortal.fiscalPosition */
  {
    id: 'df3d5480-e96d-5bd2-86f6-9a19090d8c80',
    name: 'businessPartnerPortal.fiscalPosition.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'dd637847-5de0-5021-9374-c1d04c016774',
    name: 'businessPartnerPortal.fiscalPosition.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ab2303f3-afeb-545a-9873-4efc61add03f',
    name: 'businessPartnerPortal.fiscalPosition.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'befda5a6-13b9-5fe3-a9c9-eb8a9266ad65',
    name: 'businessPartnerPortal.fiscalPosition.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '33bc33b1-be37-5aa7-a4f8-b5d286711d39',
    name: 'businessPartnerPortal.fiscalPosition.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fe8951c8-a53a-5acb-b997-12a6918cdf38',
    name: 'businessPartnerPortal.fiscalPosition.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.fiscalPosition */

  /* #region businessPartnerPortal.taxFiscalPosition */
  {
    id: '256cc6d4-2d0f-55ba-b8e9-ac252ca6b92e',
    name: 'businessPartnerPortal.taxFiscalPosition.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '248f348c-aaa7-5acf-b7f4-70133770cc75',
    name: 'businessPartnerPortal.taxFiscalPosition.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '562dcc32-03ca-50f4-a1b2-7db92f564bf7',
    name: 'businessPartnerPortal.taxFiscalPosition.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '4a9ac35d-5654-57b4-ac52-7f65a4929778',
    name: 'businessPartnerPortal.taxFiscalPosition.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c70611bc-8fb3-55d6-92d2-5a6e1005951c',
    name: 'businessPartnerPortal.taxFiscalPosition.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'cc25c2bf-1fbd-5fc7-bd56-c388da68faac',
    name: 'businessPartnerPortal.taxFiscalPosition.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.taxFiscalPosition */

  /* #region businessPartnerPortal.taxGroup */
  {
    id: 'aa4c30cf-7840-5648-a8e3-07a48822966c',
    name: 'businessPartnerPortal.taxGroup.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c8c5fce3-b134-58f6-b7db-247e1c03cf79',
    name: 'businessPartnerPortal.taxGroup.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '7cc192fb-bac7-52c9-87de-a4c2824a78a0',
    name: 'businessPartnerPortal.taxGroup.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '30d89096-02db-5dee-a860-f63713f8b4b6',
    name: 'businessPartnerPortal.taxGroup.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '736f9279-d7cd-50c4-8a34-1b4f51409883',
    name: 'businessPartnerPortal.taxGroup.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '2488b938-5f03-531d-93f2-fc4b6d6aad5d',
    name: 'businessPartnerPortal.taxGroup.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.taxGroup */
];

export const keyValues = [
  {
    id: '3bc2bb42-ec89-4af3-9778-558a16e6250f',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Role ID for the business partner portal contacts',
  },
  {
    id: '5aed2f5d-b8d5-437b-9055-584b3619aa12',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Parent tenant ID for the business partner portal',
  },
  {
    id: '1302b215-ed8a-48ee-b54e-df985a15dc2a',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'OAuth client ID for the business partner portal',
  },
];
