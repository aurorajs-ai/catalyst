import { DrizzleCriteria, ICriteria } from '@aurorajs.dev/core-back';
import { Global, Module } from '@nestjs/common';

// `DrizzleCriteria` is registered under BOTH its own class token AND the
// `ICriteria` port token (aliased via `useExisting`, sharing one instance):
// the F2-generated Drizzle repositories (`*.repository.ts`) type their
// `criteria` constructor param as the CONCRETE `DrizzleCriteria` class
// (implicit type-based injection), not the `ICriteria` abstraction the
// Sequelize-era repositories used — a CLI template gap, not a design choice
// (see F3 group 12 handoff). Registering only `{ provide: ICriteria, ... }`
// leaves every generated repository unable to resolve its own constructor
// param. Reported as a follow-up for `aurora-catalyst-cli`'s Drizzle
// repository `.eta` template (should depend on `ICriteria`, matching
// HR-PORTS-001 and the Sequelize template it replaces).
@Global()
@Module({
  providers: [
    DrizzleCriteria,
    {
      provide: ICriteria,
      useExisting: DrizzleCriteria,
    },
  ],
  exports: [DrizzleCriteria, ICriteria],
})
export class CriteriaConfigModule {}
