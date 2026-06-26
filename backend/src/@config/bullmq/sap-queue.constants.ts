export const SAP_SYNC_QUEUE = 'sap-sync';
export const SAP_SYNC_COMPLETED_RETENTION = { count: 1000, age: 604800 } as const;
export const SAP_SYNC_FAILED_RETENTION = { count: 5000, age: 2592000 } as const;
