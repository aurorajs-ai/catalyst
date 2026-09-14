/**
 * @aurora-catalyst-generated
 * @source cliter/biller
 */
import { BillerKeysEnum } from '@api/biller/shared/types';
import { ToolsKeyValueTypeEnum } from '@api/graphql';

export const boundedContexts = [
  {
    id: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    name: 'Biller',
    root: 'biller',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'e0973749-b9f6-58cb-b10c-e0f9485a3925',
    name: 'biller.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },

  /* #region biller.customer */
  {
    id: 'd0ae1e26-7dd7-58ce-9fa3-375530cb26a8',
    name: 'biller.customer.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'c59666e0-5a8f-541a-bb4c-302e17ef06a9',
    name: 'biller.customer.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '9438a71e-38b8-5a45-9894-76d95435a956',
    name: 'biller.customer.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'f6c464e8-57d6-5ab0-b773-b39e52c33e5d',
    name: 'biller.customer.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '902bd7ee-92c8-5921-9859-90e73cc5347e',
    name: 'biller.customer.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '4692900e-b442-5978-ba4b-7fc9913b5685',
    name: 'biller.customer.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.customer */

  /* #region biller.tariff */
  {
    id: '4258dbef-3a36-5283-9fc1-81c2ea0ac5da',
    name: 'biller.tariff.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '26ef3e6c-39ce-5d4f-b39e-ecb0ebcb788e',
    name: 'biller.tariff.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'd12dbccf-b3a6-5e8f-a9ba-89ac5b524d6b',
    name: 'biller.tariff.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '52de8113-6a19-5c75-bfe0-07d852efa2a6',
    name: 'biller.tariff.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'c275a208-9fde-54fc-951c-6be7c724d434',
    name: 'biller.tariff.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'a31963b8-e349-5d6e-a4e5-4ea8a7493133',
    name: 'biller.tariff.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.tariff */

  /* #region biller.device */
  {
    id: '9ff64e2a-910c-5fb7-aeb6-52a8ba00e7e1',
    name: 'biller.device.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '5611c7ca-eed2-5279-9f3a-1361f1e607c5',
    name: 'biller.device.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '1bd33004-fb01-5174-b824-397e08663d38',
    name: 'biller.device.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '91f3995b-c9cc-5ad9-8174-b8dd03527aed',
    name: 'biller.device.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '2206eb49-0d3a-5f2e-889f-8323e249593b',
    name: 'biller.device.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '50729097-ba7e-59f1-8763-cae85137f7c4',
    name: 'biller.device.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.device */

  /* #region biller.transit */
  {
    id: 'df1d6b78-15be-5067-abdc-ccaf357695d0',
    name: 'biller.transit.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'e2b7b5a7-5aae-53ee-a7ff-a3dd18b014e9',
    name: 'biller.transit.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '52f5c6ac-087d-502e-a464-47f07456882f',
    name: 'biller.transit.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'a56d59c5-76a4-5b23-bc44-ac916502b7b1',
    name: 'biller.transit.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '13b3591b-599d-5685-b7d8-9480b61d4951',
    name: 'biller.transit.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '6a5876ec-e0b8-5ecb-bb5f-a519bb5a91cf',
    name: 'biller.transit.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.transit */

  /* #region biller.service */
  {
    id: 'c967abcc-d13d-5e38-9dc9-01631abe853e',
    name: 'biller.service.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'b5e17090-91f2-51c1-9bdb-3b4d538aeb10',
    name: 'biller.service.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'b47d7fa2-eceb-5e78-ab9c-58aa4f9641be',
    name: 'biller.service.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '36b0cb44-2bee-5097-8d90-e2c4d12c0014',
    name: 'biller.service.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '58f96fdd-1f53-5cc6-b87c-1445b5cd45a6',
    name: 'biller.service.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '3ff4aea4-55d9-555c-ad94-116de5251497',
    name: 'biller.service.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.service */

  /* #region biller.charge */
  {
    id: '3001f3f1-e55c-584f-8914-4c4bdc87ddb0',
    name: 'biller.charge.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'bd32baee-b4ff-52e4-b1f0-d73aa3ea3f25',
    name: 'biller.charge.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '35ba0f8f-6813-56e1-a42f-96f879e08435',
    name: 'biller.charge.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '0ddc2012-5513-5edd-a7bf-c50a165cda63',
    name: 'biller.charge.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '5fda7f69-995a-5c46-a169-2d5b0994b5d3',
    name: 'biller.charge.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '50eadacb-8840-5d4d-99e0-7471aed9c12f',
    name: 'biller.charge.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.charge */

  /* #region biller.billingRun */
  {
    id: 'd98dd6f6-eb6d-57a7-bd11-8462d73e49e8',
    name: 'biller.billingRun.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'f8658af6-70ec-53a8-9379-58d6f3a8e3b2',
    name: 'biller.billingRun.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'bd4dc95d-dca1-5742-808c-0088a73deeb2',
    name: 'biller.billingRun.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '966cf419-dc1a-553f-87c9-90fd0b58f669',
    name: 'biller.billingRun.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '34c34b50-eaf8-5d7f-9732-4fa46bb63a36',
    name: 'biller.billingRun.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '07e53df0-1eff-5a57-bc5d-1ffd178d9b34',
    name: 'biller.billingRun.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  // MANUALLY MAINTAINED — re-apply after regen (design D13): one distinct permission per
  // control-plane additionalApis endpoint, instead of sharing biller.billingRun.update.
  {
    id: '3f6c91af-21d3-4c37-a089-504cdce9d25f',
    name: 'biller.billingRun.launch',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '6a4a4b3d-c2b1-477b-b18b-e3d913a02df3',
    name: 'biller.billingRun.retryCustomer',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'b6f89ecf-a76c-42c7-949c-95198d81168e',
    name: 'biller.billingRun.cancel',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.billingRun */

  /* #region biller.billingRunStage */
  {
    id: 'c53173a5-887a-5061-848c-785be83baf84',
    name: 'biller.billingRunStage.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'ab4708e1-14e1-5506-b538-6775fc0c09ae',
    name: 'biller.billingRunStage.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '21d7d178-1679-5c7d-b8d4-6b25e05ee077',
    name: 'biller.billingRunStage.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'a3fab8f5-ce5f-5721-bfef-cb5fd12a5d46',
    name: 'biller.billingRunStage.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'bba8c99b-5a79-5521-a8fa-9a8099928ef7',
    name: 'biller.billingRunStage.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '11c6335f-3f15-5321-9022-5a5645a7d280',
    name: 'biller.billingRunStage.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.billingRunStage */

  /* #region biller.billingRunError */
  {
    id: 'c2b9a527-1e97-553d-8bb3-82c31e5aca7a',
    name: 'biller.billingRunError.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '0e0ecd63-5fff-5db6-b9d3-389fb1e63bfd',
    name: 'biller.billingRunError.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '2c4105f0-2a3e-5880-b732-89e9e617ec3a',
    name: 'biller.billingRunError.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '438b87b4-8210-5886-a74b-0ead53ba07d9',
    name: 'biller.billingRunError.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '6dd98287-0120-5e00-8808-23a675449646',
    name: 'biller.billingRunError.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'ed130e87-46b9-5523-aaa3-3bad0810bb13',
    name: 'biller.billingRunError.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.billingRunError */

  /* #region biller.billingPeriod */
  {
    id: 'ad4cf3b8-0833-5523-9bfb-90a036bf0854',
    name: 'biller.billingPeriod.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'b59dec28-fcd6-5c6b-aaa8-29820f00d48f',
    name: 'biller.billingPeriod.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'abdc933c-dedf-5cfc-9ce6-16aa5980075e',
    name: 'biller.billingPeriod.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '08e931cf-4db2-58d2-8f70-4e7ec1a48a49',
    name: 'biller.billingPeriod.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '50ad2309-e526-5f11-bb78-80f19fafb063',
    name: 'biller.billingPeriod.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '2d4ce484-d974-5e64-89cc-2af7605a8620',
    name: 'biller.billingPeriod.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.billingPeriod */

  /* #region biller.invoice */
  {
    id: '0477be13-73ea-5fd2-8301-91e6de061ab6',
    name: 'biller.invoice.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '8d4ea747-7b85-5431-9931-ffb4f77babfd',
    name: 'biller.invoice.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '4cef0fa6-7e0d-59f7-8ff1-f2c7b170bc8c',
    name: 'biller.invoice.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'f7e8cde6-68e8-56dc-9f49-7ee29ad62247',
    name: 'biller.invoice.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'c9a1cf42-5246-570e-b654-bd04c72183df',
    name: 'biller.invoice.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '43c00c61-4e90-52cf-a264-d670ae336ed6',
    name: 'biller.invoice.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.invoice */

  /* #region biller.invoiceLine */
  {
    id: '26864914-0376-5468-987e-6d798fb3f33b',
    name: 'biller.invoiceLine.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '1764d5a5-5162-5c65-a603-2b8145ddffec',
    name: 'biller.invoiceLine.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'd82adc76-bbcf-5f2b-96f8-5a5d8a858cf8',
    name: 'biller.invoiceLine.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'f0e2146f-b7b0-541c-afd7-48ae3cbdbf21',
    name: 'biller.invoiceLine.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'e0f6ef87-0d91-5f9c-9cb7-f7a9d5f40188',
    name: 'biller.invoiceLine.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '9d423c42-5a14-5f25-9290-eaae2f4f6ce2',
    name: 'biller.invoiceLine.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.invoiceLine */

  /* #region biller.remittance */
  {
    id: '5c15e6ec-34b8-51ef-9005-d598bb15b257',
    name: 'biller.remittance.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'bf93d0d6-cf13-5fe0-8902-9deb0bcb7058',
    name: 'biller.remittance.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '94dd8db8-4cac-5494-b4b6-65372b8357de',
    name: 'biller.remittance.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'ee9f42da-67d8-526e-a5cb-f228b28379f5',
    name: 'biller.remittance.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '6f7acdd7-9f37-5936-a7fe-7c62a7e9ca86',
    name: 'biller.remittance.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'db0809d7-b6ef-5f1d-9136-5cf561be3788',
    name: 'biller.remittance.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.remittance */

  // #region AI customizations — hand-written navigation surface: `biller.master` groups the
  // master-data screens (customer, tariff, device, service) under one collapsible sidebar node.
  // It guards no endpoint; it only decides whether the group is visible. Re-apply after a regen.
  /* #region biller.master */
  {
    id: '86beec97-7883-43f5-b4f1-dde93e22847b',
    name: 'biller.master.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.master */
  // #endregion

  /* #region biller.billingCycle */
  {
    id: '2eacc6da-b768-576d-bbbf-8eced760ba68',
    name: 'biller.billingCycle.access',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'e11156c3-2e17-5e4a-90d5-85b7d2d3112c',
    name: 'biller.billingCycle.get',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '1c37dd2d-e95b-5575-a549-3891761d727a',
    name: 'biller.billingCycle.create',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '9d1c2afc-3d7b-552c-abc4-a632fe68ac76',
    name: 'biller.billingCycle.update',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: '76b4bf4d-74cb-555d-b476-5565ab4b3cef',
    name: 'biller.billingCycle.upsert',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  {
    id: 'de0d9733-95ca-5bd7-abf0-fc8238f379f9',
    name: 'biller.billingCycle.delete',
    boundedContextId: '0a6be688-c41b-5a02-afbd-a713b6cf40f4',
    roleIds: [],
  },
  /* #endregion biller.billingCycle */
];

// Manually maintained, re-apply after any regen of the biller bounded context (design D12): the
// five billing-run runtime parameters, seeded with value: null so they exist from the first boot
// and an operator can fill them in from the panel. `TOOLS_KEY_VALUE_SEEDER` in `biller.seeder.ts`
// excludes 'value' from conflictUpdateFields, so a reboot never overwrites a value already set.
export const keyValues = [
  {
    id: '350b9b2b-a036-41c9-a78e-001e0d27daf4',
    key: BillerKeysEnum.BILLING_VAT_RATE,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description: 'VAT rate applied to the invoice base (e.g. 0.21).',
  },
  {
    id: 'cecb931d-3ab1-45f6-ba80-f8cd48236ff5',
    key: BillerKeysEnum.BILLING_VAT_ROUNDING,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Invoice VAT rounding rule: TOTAL (rounded once on the total) or LINE (rounded per line).',
  },
  {
    id: 'dfa68302-edc7-4ef7-bf6e-7119f2a276ab',
    key: BillerKeysEnum.BILLING_DUE_DAYS,
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Number of days added to the issue date to compute the invoice due date.',
  },
  {
    id: 'c11b7bd2-b65d-4f95-82dc-7fb985dfb152',
    key: BillerKeysEnum.BILLING_INVOICE_NUMBER_FORMAT,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Composition pattern for the invoice number the backend assigns from its sequence.',
  },
  {
    id: '072e182f-91dc-44a5-8381-f6f3a1b18703',
    key: BillerKeysEnum.BILLING_PRORATION_BASE,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Refund proration base: MONTHLY (whole months) or DAILY (calendar days).',
  },
];
