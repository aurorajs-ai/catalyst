export * from './compute-study-response.types';
export * from './compute-study.handler';
export * from './engine-assembly.types';
export * from './engine-input.assembler';
export * from './engine.errors';

import { ComputeStudyHandler } from './compute-study.handler';
import { EngineInputAssembler } from './engine-input.assembler';

/** Spread into the generated gap-finder.module.ts (barrel-and-spread, HR-CODEGEN-001). */
export const GapFinderEngineHandlers = [ComputeStudyHandler];
export const GapFinderEngineServices = [EngineInputAssembler];
