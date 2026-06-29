// ignored file
/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
export const boundedContexts = [
  {
    id: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    name: 'Hub',
    root: 'hub',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'd97cd0e1-1d45-5e39-9a52-52fe82925362',
    name: 'hub.access',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },

  /* #region hub.app */
  {
    id: 'aeb9dbf4-781b-5456-9d14-d257a6847bdc',
    name: 'hub.app.access',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: 'e24fd0b5-6b76-5449-af04-d2c824a8ef4c',
    name: 'hub.app.get',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: '1a464ac3-76bc-57c5-95e3-423fb4992deb',
    name: 'hub.app.create',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: '14274bf1-b530-5f5e-85ed-fafa8b31ee87',
    name: 'hub.app.update',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: '6cba6de9-4133-5e8d-b543-221bc4a44c96',
    name: 'hub.app.upsert',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: 'db882540-c152-5652-a242-bcee688ece10',
    name: 'hub.app.delete',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  /* #endregion hub.app */

  /* #region hub.app-account */
  // FIX 6: renamed from hub.app-account.* → hub.appAccount.* to match the @Auth strings
  //         emitted by the code generator (camelCase aggregate name). IDs are preserved
  //         so existing grants are not revoked on re-seed.
  {
    id: '591027a7-3c5e-4854-8b2f-71fec26025ff',
    name: 'hub.appAccount.access',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: 'f556a67f-cd4e-42dc-a1a1-f36aee5e356a',
    name: 'hub.appAccount.get',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: 'b1babc8f-a50c-4a18-8e8d-27b4b8cce5ab',
    name: 'hub.appAccount.create',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: 'ada93323-f82a-46cf-aa4d-f00188fb357c',
    name: 'hub.appAccount.update',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: '1e6cde11-4049-44fb-a180-746b8a581ea7',
    name: 'hub.appAccount.upsert',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  {
    id: '6eb986c4-e8b1-4780-9d70-18dcf9ea2408',
    name: 'hub.appAccount.delete',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  /* #endregion hub.app-account */

  /* #region hub.launchpad */
  // FIX 3: hub.launchpad.access gates all user-facing launchpad endpoints (get-apps,
  //         toggle-favorite, reorder-apps, my-preferences). Any authenticated account
  //         that should see the hub launchpad must hold this permission.
  // NOTE: renamed from hub.dashboard.access (FIX 6 pattern); ID preserved so existing
  //       grants are not revoked on re-seed.
  {
    id: 'c3a8f2d1-4e7b-4a0c-9b6e-8d5f2e1a3c7b',
    name: 'hub.launchpad.access',
    boundedContextId: 'ff6ad875-e958-5840-8d22-203587c5a0e6',
    roleIds: [],
  },
  /* #endregion hub.launchpad */
];
