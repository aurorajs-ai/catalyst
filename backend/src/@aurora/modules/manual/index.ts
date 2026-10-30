// Deliberately NOT re-exported from `@aurora/modules/index.ts`: the resolvers import `Auth` from
// `@aurora/decorators`, which imports that root barrel, so exporting this module there closes an
// import cycle (HR-MODGRAPH-001). `app.module.ts` imports it from this barrel directly.
export * from './application/index.js';
export * from './domain/index.js';
export * from './infrastructure/index.js';
export * from './manual.module.js';
export * from './resolvers/index.js';
