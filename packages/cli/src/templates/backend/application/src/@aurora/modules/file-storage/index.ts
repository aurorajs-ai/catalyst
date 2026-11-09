// PUBLIC surface of the file storage port. Deliberately does NOT re-export the adapter sub-barrel:
// an adapter is reachable only through its own explicit sub-import, from `@config/file-storage` and
// its own specs (HR-BARRELS-004).
export * from './file-storage-catalog-providers.js';
export * from './file-storage.error.js';
export * from './file-storage.types.js';
