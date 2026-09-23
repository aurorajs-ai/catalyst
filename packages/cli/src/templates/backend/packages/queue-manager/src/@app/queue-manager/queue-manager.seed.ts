/**
 * queue-manager bounded context seed — four tiered permissions (Design D5).
 *
 * Permissions:
 *   queue-manager.read    — view queues, jobs, redis stats
 *   queue-manager.operate — retry, promote, pause, resume
 *   queue-manager.author  — add, duplicate, update-job-data (payload authoring)
 *   queue-manager.destroy — clean, empty, obliterate (destructive ops)
 */
export const boundedContexts = [
  {
    id: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    name: 'Queue Manager',
    root: 'queue-manager',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '09f7836f-6e42-5fe3-a525-572609c3ac98',
    name: 'queue-manager.access',
    boundedContextId: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    roleIds: [],
  },
  {
    id: '7e8e8f33-de56-4ecb-815c-02bb8e21d9c2',
    name: 'queue-manager.read',
    boundedContextId: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    roleIds: [],
  },
  {
    id: '661c5bb1-2787-45c2-8c19-601190be747b',
    name: 'queue-manager.operate',
    boundedContextId: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    roleIds: [],
  },
  {
    id: '9b5914c4-56df-4218-951b-b5162292f5f7',
    name: 'queue-manager.author',
    boundedContextId: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    roleIds: [],
  },
  {
    id: '84be69a7-8360-4554-8224-e828ace56ef8',
    name: 'queue-manager.destroy',
    boundedContextId: 'c7c4c096-3701-5bf7-a3c8-98ea897be45e',
    roleIds: [],
  },
];
