// Barrel for the iam supplier side of @bridges.
// Consumed by @bridges/bridges.module.ts (wired by the identity installer),
// which imports IAM_BOUNDED_CONTEXT_SEEDER / IAM_CLIENT_READER /
// IAM_PERMISSION_SEEDER from '@bridges/iam'.
export * from './bounded-context';
export * from './client';
export * from './permission';
