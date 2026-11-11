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

  /* #region businessPartnerPortal.paymentMethod */
  {
    id: '81c6c2e4-def5-5552-a8e9-087816775d3f',
    name: 'businessPartnerPortal.paymentMethod.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '6273b646-815d-56fb-a5cf-193cff464d19',
    name: 'businessPartnerPortal.paymentMethod.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b3a730d9-ad3a-5bf1-814d-a782ef610dca',
    name: 'businessPartnerPortal.paymentMethod.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c8f70b7b-51e8-58f1-9e59-f70ad7e81025',
    name: 'businessPartnerPortal.paymentMethod.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '4713f565-c881-50e3-b802-347c1c677a3b',
    name: 'businessPartnerPortal.paymentMethod.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'daf35d32-e3b8-5b79-93c9-292dbbe91d7e',
    name: 'businessPartnerPortal.paymentMethod.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.paymentMethod */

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

  /* #region businessPartnerPortal.partnerPaymentMethod */
  {
    id: '73256ffa-4ad0-5d17-b330-c255134b5e55',
    name: 'businessPartnerPortal.partnerPaymentMethod.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b8160144-41b5-57eb-8eea-3dfc272b4c4a',
    name: 'businessPartnerPortal.partnerPaymentMethod.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8dbb534d-4941-55d5-bdef-2092b27b7851',
    name: 'businessPartnerPortal.partnerPaymentMethod.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'ac28d0a4-03e0-5612-a60f-46725de3f76d',
    name: 'businessPartnerPortal.partnerPaymentMethod.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'b5eba77c-52cb-557d-bc5d-36d96099d4db',
    name: 'businessPartnerPortal.partnerPaymentMethod.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'f3fd300a-95cd-50f5-8fc2-877c6f1ab5e5',
    name: 'businessPartnerPortal.partnerPaymentMethod.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.partnerPaymentMethod */

  // Hand-written: the YAML has no key for a non-CRUD permission, and regen only appends module
  // blocks, so these entries survive it. They guard the supplier-document TENANT endpoints and are
  // deliberately separate from `businessPartnerPortal.supplierDocument.*`, which also opens the
  // unscoped admin reads. Ids: uuidv5(<name>, '3eb6ecd7-2f06-4d41-934c-3f813c96982a'). Precedent:
  // `iam.sudo` in `@app/iam/iam.seed.ts`.
  {
    id: 'ab0a04ab-4a26-597d-ae3d-69b49f1b2251',
    name: 'businessPartnerPortal.tenantSupplierDocument.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '5571c63e-eef4-5cd9-9b0b-4eb68359b116',
    name: 'businessPartnerPortal.tenantSupplierDocument.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },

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
  // Hand-added (additionalApis force-duplicate): not generated, re-apply if a regen drops it.
  {
    id: 'ef62fa95-b8b9-466e-85ce-56057c7e1075',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  // Hand-added (additionalApis accept-review): not generated, re-apply if a regen drops it.
  {
    id: '1654d059-5bc2-4466-a965-666a3af6912d',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.acceptReview',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  // Hand-added (additionalApis release-hold): not generated, re-apply if a regen drops it.
  {
    id: '614b3565-deec-476c-8ed9-38a733b44dd7',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.releaseHold',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  // Hand-added (additionalApis reprocess): not generated, re-apply if a regen drops it.
  {
    id: '258c981f-6cd0-4395-8ff8-a86cbb071d34',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.reprocess',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  // Hand-added (additionalApis download-supplier-document): not generated, re-apply if a regen drops it.
  {
    id: '10ece714-ddae-5be7-8ae4-a1882067b9ce',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  // Hand-added (additionalApis report-erp-status): not generated, re-apply if a regen drops it.
  {
    id: 'd4395785-a362-5d07-8f34-bd96e92e1204',
    name: 'businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus',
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

  // #region AI customizations — permisos de la superficie de navegación hand-written:
  // grupos del menú que no corresponden a ningún módulo del YAML.
  /* #region businessPartnerPortal.master */
  {
    id: '0d21b7c3-76e3-4da4-add6-85eccad7ded9',
    name: 'businessPartnerPortal.master.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.master */
  // Grupo "Extracción" del menú: diccionario y plantilla de extracción.
  /* #region businessPartnerPortal.extraction */
  {
    id: '461b91a6-bba1-42f7-8107-5bb7747d4e76',
    name: 'businessPartnerPortal.extraction.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.extraction */
  // #endregion AI customizations

  /* #region businessPartnerPortal.purchaseInvoicePositionTax */
  {
    id: '9a605ddf-67f6-5733-a376-fe4ed53ba1a8',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '144581b1-e8ae-573f-8c02-1241fbf756b8',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'e91cde92-6301-5da4-afb1-355430b5167d',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '7025cc3c-d97b-54b7-a5a6-54eec91fdb58',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '6514047f-26d2-51ca-ac95-675c52954d05',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'a85d6775-4e91-57cb-81fa-d1b399c9fe6d',
    name: 'businessPartnerPortal.purchaseInvoicePositionTax.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.purchaseInvoicePositionTax */

  /* #region businessPartnerPortal.purchaseInvoiceTaxBreakdown */
  {
    id: '358e45f7-cdc4-5e6a-b654-1d616c2f018a',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8705d8a9-064c-5059-b5a4-937e6b982c82',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8d0ec650-eac7-5a1c-91a5-b063b6c46678',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'd6b3d199-400b-52c8-8bea-b5b95dabac4b',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'c6268188-400e-5e90-b2dc-8c1ad12396e6',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'f5f7992e-9e74-52f3-ad91-724d9a277128',
    name: 'businessPartnerPortal.purchaseInvoiceTaxBreakdown.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.purchaseInvoiceTaxBreakdown */

  /* #region businessPartnerPortal.purchaseInvoiceTrace */
  {
    id: '0e5b7d1b-d1ab-5e9d-9438-f899f438bb2d',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '465e8122-80a1-5471-9e3c-9b8beb921342',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fff1aef2-77b1-5f20-b7e1-3ad513a8cc68',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'd670da14-69d6-5ce2-a17e-170de1402625',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'a98379c3-e3dd-5666-946b-a27953901cff',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'fd0930ac-92fa-5a73-aa8f-82f4d4237039',
    name: 'businessPartnerPortal.purchaseInvoiceTrace.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.purchaseInvoiceTrace */

  /* #region businessPartnerPortal.partnerAddress */
  {
    id: '20592f52-0c22-5ea4-bf50-e96a0cd991a5',
    name: 'businessPartnerPortal.partnerAddress.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '4c220a3b-f700-564b-bfe6-f454b977f242',
    name: 'businessPartnerPortal.partnerAddress.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '2f145208-dfe7-574e-9f0e-27f4cadccf9f',
    name: 'businessPartnerPortal.partnerAddress.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'd6d2efc4-ff37-5b2a-98b5-a5d6ba854831',
    name: 'businessPartnerPortal.partnerAddress.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'f61c1c2f-74ff-5cb3-a773-23556fd1f30c',
    name: 'businessPartnerPortal.partnerAddress.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '9ce5d31b-57a6-5d61-ad7c-fa68db8ff590',
    name: 'businessPartnerPortal.partnerAddress.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.partnerAddress */

  /* #region businessPartnerPortal.extractionField */
  {
    id: 'fcf0bea3-4f0c-555f-8438-4a89af1afc98',
    name: 'businessPartnerPortal.extractionField.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '5b459b26-24f4-5692-b696-88fc0d623c33',
    name: 'businessPartnerPortal.extractionField.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'cfde7d5f-9876-5bd4-b8ce-8ecc9272efc2',
    name: 'businessPartnerPortal.extractionField.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '7d2a5afa-0db7-5e33-bc3a-72e04e2dea3b',
    name: 'businessPartnerPortal.extractionField.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '771225cf-b3ec-5c58-bbac-1fb155c2c31e',
    name: 'businessPartnerPortal.extractionField.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'a7e5eb00-1df3-5247-83d2-2b9e85101560',
    name: 'businessPartnerPortal.extractionField.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.extractionField */

  /* #region businessPartnerPortal.extractionTemplateField */
  {
    id: 'bb9ca3a6-0d48-5207-9de5-87316ed507d5',
    name: 'businessPartnerPortal.extractionTemplateField.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '579f492d-ef76-5268-a5aa-b31a475230ef',
    name: 'businessPartnerPortal.extractionTemplateField.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1137fd13-ae2c-5e2c-b7d5-bd1cc89a5845',
    name: 'businessPartnerPortal.extractionTemplateField.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '29917cd0-b398-5aeb-852f-b72c7b3f862a',
    name: 'businessPartnerPortal.extractionTemplateField.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: 'eafa93ed-27aa-5863-a063-5d025ea86a9c',
    name: 'businessPartnerPortal.extractionTemplateField.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '3a316452-5b0f-5387-8050-268ac6d98d2c',
    name: 'businessPartnerPortal.extractionTemplateField.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.extractionTemplateField */

  /* #region businessPartnerPortal.legalEntityExtractionField */
  {
    id: 'dfd121c2-fe13-5294-832f-66317cde0105',
    name: 'businessPartnerPortal.legalEntityExtractionField.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '0b78e1bd-0fe1-5ca2-8584-e0ba8cbf60b5',
    name: 'businessPartnerPortal.legalEntityExtractionField.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '0901163c-0441-57bf-98c7-0e6fdaf59b68',
    name: 'businessPartnerPortal.legalEntityExtractionField.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '688aaab9-29c6-5547-b2e1-4f4c4ce0fe48',
    name: 'businessPartnerPortal.legalEntityExtractionField.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '8f23e4ad-fb1e-5f2d-b00e-eb1b33e78896',
    name: 'businessPartnerPortal.legalEntityExtractionField.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '08079c34-6c3f-5e37-abd6-9a0ecaf19321',
    name: 'businessPartnerPortal.legalEntityExtractionField.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.legalEntityExtractionField */

  /* #region businessPartnerPortal.partnerExtractionField */
  {
    id: '280ccfa6-dd88-560b-a001-2e0c932cb65d',
    name: 'businessPartnerPortal.partnerExtractionField.access',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '93bf64b0-6e77-5ce7-9425-7c746ea61dea',
    name: 'businessPartnerPortal.partnerExtractionField.get',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '4a50753d-4d4c-509e-881b-e4ff58b456a4',
    name: 'businessPartnerPortal.partnerExtractionField.create',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '1f322684-7c15-554f-b11a-e8495403341a',
    name: 'businessPartnerPortal.partnerExtractionField.update',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '80425e13-3798-510c-b42c-3ae0b63cf277',
    name: 'businessPartnerPortal.partnerExtractionField.upsert',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  {
    id: '31d3c28b-d926-55eb-a741-8f7a4a3f5452',
    name: 'businessPartnerPortal.partnerExtractionField.delete',
    boundedContextId: '2e0de2e9-01d2-5c1b-b22a-ccaa093443c0',
    roleIds: [],
  },
  /* #endregion businessPartnerPortal.partnerExtractionField */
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
  {
    id: '35068fd9-efdd-48e5-bc41-6efa71081d77',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DISCARD_THRESHOLD,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Classification confidence (0 to 1) below which a received document is discarded as not being an invoice',
  },
  {
    id: '6fc3a24b-45a4-4043-b191-a912ec06929e',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_DOUBT_THRESHOLD,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Classification confidence (0 to 1) below which a document classified as an invoice is flagged as doubtful',
  },
  {
    id: 'b940dbe0-9b93-4920-bd7f-369e59c97140',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_CONFIDENCE_THRESHOLD,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Step 1 confidence (0 to 1) below which a field that holds a value is read again by extraction step 2. Empty turns this trigger off: step 2 then runs only when the effective extraction profile has fields',
  },
  {
    id: 'aa0bbf90-3bd6-48e2-84eb-f697f2723702',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_MODEL,
    type: ToolsKeyValueTypeEnum.STRING,
    value: 'claude-sonnet-5-5',
    isCached: true,
    isActive: true,
    description: 'Anthropic model that reads the fields of extraction step 2',
  },
  {
    id: 'df759043-afa5-4340-b71c-9ac241ac7a5a',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE,
    type: ToolsKeyValueTypeEnum.BOOLEAN,
    value: 'false',
    isCached: true,
    isActive: true,
    description:
      'When true, extraction step 2 sends its request through the Anthropic Message Batches API: cheaper, but the answer can take up to 24 hours and the invoice waits in the EXTENDING state',
  },
  {
    id: '7d1c9a52-3e0b-4f6e-9a47-2b8f5c1d6e03',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_IDENTIFICATION_SUPPLIER_NAME_MATCH_THRESHOLD,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '0.8',
    isCached: true,
    isActive: true,
    description:
      'Minimum name score (0 to 1) a supplier needs to be assigned when the CIF read matches several suppliers. The score is the share of the words of the shorter name, read or master, found in the other one',
  },
  {
    id: 'c5a84e17-9b2d-4d3a-8e61-f0a7b3d29c48',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_IDENTIFICATION_SUPPLIER_NAME_MATCH_MARGIN,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '0.3',
    isCached: true,
    isActive: true,
    description:
      'Minimum lead (0 to 1) of the best supplier name score over the second best to assign it when the CIF read matches several suppliers. A tie never assigns',
  },
  {
    id: 'e074eb2d-6442-4926-85a9-5e98442cec56',
    key: BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_PROCESSING_TIMEOUT_MINUTES,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: false,
    isActive: true,
    description:
      'Time in minutes an invoice may stay in RECEIVED, EXTENDING, PROCESSING or EXTRACTED before the hourly sweep moves it to ERROR with TIMEOUT or enqueues its processing again. Empty means 60. Raise it when the step 2 batch mode is on',
  },
];
