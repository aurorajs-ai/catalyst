/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
export const boundedContexts = [
  {
    id: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    name: 'Fiscal',
    root: 'fiscal',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'cdc04931-24e4-5cb5-be9f-b434fceb88ef',
    name: 'fiscal.access',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },

  /* #region fiscal.taxGroup */
  {
    id: '29314c12-1bcd-5417-8323-922719eafc3d',
    name: 'fiscal.taxGroup.access',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'b44df495-44d1-5a95-9ab4-f6b417e8f129',
    name: 'fiscal.taxGroup.get',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'b76738ec-df7f-52a1-8970-404ad0b3c3b3',
    name: 'fiscal.taxGroup.create',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'd8763a82-8d38-5ac5-883b-6717f3e83a8e',
    name: 'fiscal.taxGroup.update',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '49ffb25a-35f8-5201-b7f2-412a979115a6',
    name: 'fiscal.taxGroup.upsert',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '64fd270d-1b03-50e3-aee9-493267302bfe',
    name: 'fiscal.taxGroup.delete',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  /* #endregion fiscal.taxGroup */

  /* #region fiscal.position */
  {
    id: 'a84b3e3b-86f9-591f-9cf6-0562fa2e9d77',
    name: 'fiscal.position.access',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '5b9cf81f-c077-54be-a07b-806105baa438',
    name: 'fiscal.position.get',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '475f625f-ff75-5be7-a5d8-696ae56dca1a',
    name: 'fiscal.position.create',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '6b100280-b548-5e0d-aa83-e9f2583d512a',
    name: 'fiscal.position.update',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '0f7f1afb-0d33-5fdd-b103-d63d71ea9938',
    name: 'fiscal.position.upsert',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'ac873adf-08cc-5da4-bbe2-beee9ef245ee',
    name: 'fiscal.position.delete',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  /* #endregion fiscal.position */

  /* #region fiscal.tax */
  {
    id: 'c443076f-76c5-5fe9-aaa7-788012bc12e3',
    name: 'fiscal.tax.access',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'dd17e1d2-dddc-5a94-a53f-e6d4718c886f',
    name: 'fiscal.tax.get',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '26371768-4d32-545b-88eb-5205f2965b01',
    name: 'fiscal.tax.create',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'f9db4218-6fa6-5ee1-b6e2-faa00dc230f9',
    name: 'fiscal.tax.update',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '8bc962cd-11f0-5c40-8c21-43d80d0c5359',
    name: 'fiscal.tax.upsert',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '2e1e9ce5-373b-5e77-88a7-e3bbd4ea0f1a',
    name: 'fiscal.tax.delete',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  /* #endregion fiscal.tax */

  /* #region fiscal.taxPosition */
  {
    id: 'dbe5e314-5594-59a9-850c-c8d3a0e36040',
    name: 'fiscal.taxPosition.access',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'efbff689-19d3-5d63-923f-5a2a2a044c2c',
    name: 'fiscal.taxPosition.get',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '9c49fff4-7edb-57ce-9ad5-28e2cebe0f7c',
    name: 'fiscal.taxPosition.create',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: 'e28cd345-3291-589f-9dfd-9ecd6ffdb2bf',
    name: 'fiscal.taxPosition.update',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '8b9798d6-5f17-5658-96a8-a354764cf4b9',
    name: 'fiscal.taxPosition.upsert',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  {
    id: '0fdfffec-9a64-5c2a-89b0-be126ab3f505',
    name: 'fiscal.taxPosition.delete',
    boundedContextId: '56aa2e75-f3b6-55d1-b073-3fb2cb493b12',
    roleIds: [],
  },
  /* #endregion fiscal.taxPosition */
];
