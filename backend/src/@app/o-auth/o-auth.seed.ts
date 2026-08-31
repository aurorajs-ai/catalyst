// ignored file
/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql';
import { IMPERSONATION_PRIVILEGE_DENYLIST_KEY } from './flows/domain/impersonation-privilege-denylist';

export const boundedContexts = [
  {
    id: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    name: 'OAuth',
    root: 'o-auth',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'aa9d97b3-6db8-552a-bd06-d606fad7696d',
    name: 'oAuth.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },

  /* #region oAuth.scope */
  {
    id: '55d9bfb7-3d8c-5d30-ac4a-7063114865f3',
    name: 'oAuth.scope.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '0f59bac8-dc51-5b06-ac5b-f05f6521eed6',
    name: 'oAuth.scope.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '72437d86-3b41-53b1-b338-d2504dcf4fb5',
    name: 'oAuth.scope.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '45bf0f38-e75f-57ea-b1e3-70eace76497c',
    name: 'oAuth.scope.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'dcca9682-253a-585d-be4a-a4b5fca010ee',
    name: 'oAuth.scope.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'e6e9aef4-25e2-5087-8d3d-6689e990dd0f',
    name: 'oAuth.scope.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.scope */

  /* #region oAuth.refreshToken */
  {
    id: 'be2ce2dd-bdf0-5e7d-843f-114c9d21b756',
    name: 'oAuth.refreshToken.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '372c80be-3ed3-5d42-b3d8-98208af346f0',
    name: 'oAuth.refreshToken.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '116c9060-fb31-5ebe-9d29-5edbd4df0c60',
    name: 'oAuth.refreshToken.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '9eae88e5-0f34-5f11-b76e-aebd4168e6fc',
    name: 'oAuth.refreshToken.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'f7edec96-1b8b-5ec1-aa7c-73e505e82293',
    name: 'oAuth.refreshToken.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '6aeac69e-9544-5d2d-b14b-dface2d12e25',
    name: 'oAuth.refreshToken.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.refreshToken */

  /* #region oAuth.application */
  {
    id: 'f58e95cf-8430-5a16-bd2b-df077cb8c956',
    name: 'oAuth.application.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '9d72dd19-0df4-5019-b607-2a366fca432d',
    name: 'oAuth.application.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'dbfd54f6-4705-5b7c-b3d3-4f5d9c8c41a3',
    name: 'oAuth.application.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'ed736a7e-d142-5f70-b2bb-d84aed6688ec',
    name: 'oAuth.application.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '6e14b3af-7449-5e4e-94f8-06b0eaf774de',
    name: 'oAuth.application.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '61fd4d9b-3c36-5582-94b6-382fb04ea356',
    name: 'oAuth.application.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.application */

  /* #region oAuth.accessToken */
  {
    id: 'df60ac99-1aad-5467-90e1-71972444d676',
    name: 'oAuth.accessToken.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '9ced98b1-27d3-5dfb-bfb7-a2f8ee212c66',
    name: 'oAuth.accessToken.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'b72d0c3e-e45d-57e6-8b1c-709c0a578e73',
    name: 'oAuth.accessToken.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'd1bfa84a-c901-550c-b48d-ae60cdf55d7b',
    name: 'oAuth.accessToken.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'c9c30f08-46d6-56a7-9376-f506e766b25a',
    name: 'oAuth.accessToken.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'df531fec-b55d-573c-938d-e4a07ce455da',
    name: 'oAuth.accessToken.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.accessToken */

  /* #region oAuth.client */
  {
    id: '9dcec3d3-8337-5a91-9a30-f0b66e7aedd4',
    name: 'oAuth.client.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '482428d1-68fe-5040-9354-4b346ccd6087',
    name: 'oAuth.client.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '529c41ae-940a-526d-98ca-7a8efb7ac0b5',
    name: 'oAuth.client.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'ece4844b-093f-5a87-b1d6-943cad2b4430',
    name: 'oAuth.client.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'eef26646-51ff-5db4-875a-b799a88ec779',
    name: 'oAuth.client.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '625f47e3-8fc2-5bc2-9242-0b75ec924d97',
    name: 'oAuth.client.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.client */

  /* #region oAuth.authorizationCode */
  {
    id: '64f4393c-1807-51e8-86be-cb08f8dacc61',
    name: 'oAuth.authorizationCode.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '9a23fedf-06e4-5eab-aae5-6061a10b93f0',
    name: 'oAuth.authorizationCode.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '827a3cf2-8711-5aff-9194-55913e70c6ab',
    name: 'oAuth.authorizationCode.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '17fea8da-31a4-528d-8045-af5fe1ff572c',
    name: 'oAuth.authorizationCode.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'd1b61706-5e1c-5588-9736-281e02c5aac1',
    name: 'oAuth.authorizationCode.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '79993a6f-48ff-5208-a8a3-fdc3aabf5519',
    name: 'oAuth.authorizationCode.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.authorizationCode */

  /* #region oAuth.credential */
  {
    id: 'b5120a49-6b18-5de3-9415-24851137e7af',
    name: 'oAuth.credential.access',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '360f34b1-2483-5a80-ad60-d60a33497c2a',
    name: 'oAuth.credential.get',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'bbadc269-ccd1-506d-a658-0d6a9a859ea6',
    name: 'oAuth.credential.create',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'f64a0369-364a-57ef-8156-8d0b94d05965',
    name: 'oAuth.credential.update',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: 'be18568d-7cc9-5150-8424-f17d8961d69e',
    name: 'oAuth.credential.upsert',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    id: '0eddd632-0f51-5982-86a8-6a8a8a85fa61',
    name: 'oAuth.credential.delete',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  {
    // uuidv5('oAuth.credential.impersonalize', '3eb6ecd7-2f06-4d41-934c-3f813c96982a') — design D7.
    // roleIds: [] is deliberate — the capability ships inert until an administrator assigns it
    // to a role in the IAM panel (proposal "New permission seed").
    id: '8a127674-76da-5936-bfbd-b4b98df43a6a',
    name: 'oAuth.credential.impersonalize',
    boundedContextId: 'f7c1bba0-4c45-5671-80e7-e8d76566ca33',
    roleIds: [],
  },
  /* #endregion oAuth.credential */
];

/**
 * F2 fix (security review, gate 12.2): the impersonation V1 veto's deny-list is
 * operator-tunable at runtime via the `tools` key-value store — see
 * `flows/domain/impersonation-privilege-denylist.ts`. Seeded with `value: null` (not the actual
 * default list): the DEFAULT deny-list lives in code as the fail-closed fallback, so leaving the
 * seeded value null is exactly "use the default" — an operator only needs to set this key when
 * deliberately OVERRIDING the default, never to activate the veto in the first place.
 */
export const keyValues = [
  {
    id: 'fb41e5a3-898a-47cc-a02d-599720fce572',
    key: IMPERSONATION_PRIVILEGE_DENYLIST_KEY,
    type: ToolsKeyValueTypeEnum.ARRAY,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Deny-list of permission names/prefixes that refuse an impersonation target (V1 veto). ' +
      'JSON array of strings; a trailing "." on an entry matches every permission under that ' +
      'module except .access/.get. Leave unset (null) to use the built-in default deny-list.',
  },
];
