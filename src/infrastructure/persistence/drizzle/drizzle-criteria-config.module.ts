import { Module } from '@nestjs/common';
import { ICriteria } from '../../../domain/persistence';
import { DrizzleCriteria } from './drizzle.criteria';

/**
 * The documented `ICriteria` → `DrizzleCriteria` DI swap point, mirroring the
 * consumer's `criteria-config.module.ts` (which today binds `ICriteria` →
 * `SequelizeCriteria`).
 *
 * NOT ACTIVATED IN F1: no consumer imports this module — the active binding
 * stays on Sequelize until a later phase (F2+) switches consumers by
 * importing this module in place of the Sequelize one. It exists so the swap
 * is a one-line module substitution, not a rewiring exercise.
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
