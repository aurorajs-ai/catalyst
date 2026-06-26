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
    id: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    name: 'QueueManager',
    root: 'queue-manager',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: 'afd3d4ea-0461-4571-9ea9-9eaf9a2b5740',
    name: 'queue-manager.access',
    boundedContextId: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    roleIds: [],
  },
  {
    id: '7e8e8f33-de56-4ecb-815c-02bb8e21d9c2',
    name: 'queue-manager.read',
    boundedContextId: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    roleIds: [],
  },
  {
    id: '661c5bb1-2787-45c2-8c19-601190be747b',
    name: 'queue-manager.operate',
    boundedContextId: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    roleIds: [],
  },
  {
    id: '9b5914c4-56df-4218-951b-b5162292f5f7',
    name: 'queue-manager.author',
    boundedContextId: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    roleIds: [],
  },
  {
    id: '84be69a7-8360-4554-8224-e828ace56ef8',
    name: 'queue-manager.destroy',
    boundedContextId: 'b7c3e2f1-4d8a-4e9b-a2c1-5f6d7e8f9a0b',
    roleIds: [],
  },
];
