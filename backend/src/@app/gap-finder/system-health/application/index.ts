export * from './refresh-source-health.handler';
export * from './system-health.handler';

import { RefreshSourceHealthHandler } from './refresh-source-health.handler';
import { SystemHealthHandler } from './system-health.handler';

/** Spread into the generated gap-finder.module.ts (barrel-and-spread, HR-CODEGEN-001). */
export const GapFinderSystemHealthHandlers = [SystemHealthHandler, RefreshSourceHealthHandler];
