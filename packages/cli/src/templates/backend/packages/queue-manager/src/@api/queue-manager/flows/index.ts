/**
 * Queue-manager flows barrel — follows the same barrel-and-spread convention
 * as Catalyst aggregates (HR-FLOWS-001 COMPLY).
 */
import {
  QueueManagerAuthorResolver,
  QueueManagerDestroyResolver,
  QueueManagerOperateResolver,
  QueueManagerReadResolver,
} from './resolvers/queue-manager.resolver.js';

export {
  QueueManagerAuthorResolver,
  QueueManagerDestroyResolver,
  QueueManagerOperateResolver,
  QueueManagerReadResolver,
};

export const QueueManagerFlowsApiResolvers = [
  QueueManagerReadResolver,
  QueueManagerOperateResolver,
  QueueManagerAuthorResolver,
  QueueManagerDestroyResolver,
];
