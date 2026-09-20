import { Module } from '@nestjs/common';
import { ICriteria } from '../../../domain/persistence/index.js';
import { DrizzleCriteria } from './drizzle.criteria.js';

/**
 * The documented `ICriteria` → `DrizzleCriteria` DI swap point.
 *
 * STILL NOT ACTIVATED as of F5: the consumer's `CriteriaConfigModule`
 * (`backend/src/@aurora/modules/criteria/criteria-config.module.ts`) wires
 * `DrizzleCriteria` directly (registered under both its own class token AND
 * the `ICriteria` port token via `useExisting`) instead of importing this
 * module — the generated Drizzle repositories inject the CONCRETE
 * `DrizzleCriteria` class, not the `ICriteria` abstraction (a CLI template
 * gap tracked as a follow-up, not this module's concern). Kept as the
 * documented swap point regardless — a future consumer wiring against the
 * `ICriteria` port directly can import this module verbatim.
 */
@Module({
  providers: [
    {
      provide: ICriteria,
      useClass: DrizzleCriteria,
    },
  ],
  exports: [ICriteria],
})
export class DrizzleCriteriaConfigModule {}
