// Hand-written IAM seed for the `storage-account` BC (D10). NOT
// `@aurora-catalyst-generated` — this BC has no blueprint schema. The bounded
// context id and the 3 permission ids are reused verbatim from the legacy
// seed (`aurora/backend/src/@api/storage-account/storage-account.seed.ts`)
// for continuity. `roleIds: []` on purpose — role↔permission assignment is
// manual via the IAM panel (project convention).
export const boundedContexts = [
  {
    id: '789a1596-88d9-4e7b-b1fb-3d9733f89917',
    name: 'Storage Account',
    root: 'storage-account',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '679fbe96-6de0-4e28-89ab-05e78f92b746',
    name: 'storageAccount.fileManager.upload',
    boundedContextId: '789a1596-88d9-4e7b-b1fb-3d9733f89917',
    roleIds: [],
  },
  {
    id: 'e2219d64-29c8-4a4d-9c94-5d8d237f21b6',
    name: 'storageAccount.fileManager.get',
    boundedContextId: '789a1596-88d9-4e7b-b1fb-3d9733f89917',
    roleIds: [],
  },
  {
    id: 'a107144f-a5f6-4a2c-9220-622893fbe95f',
    name: 'storageAccount.fileManager.copy',
    boundedContextId: '789a1596-88d9-4e7b-b1fb-3d9733f89917',
    roleIds: [],
  },
];
