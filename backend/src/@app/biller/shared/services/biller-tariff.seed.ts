import { BillerCreateTariffInput, BillerTariffFeeModeEnum } from '@api/graphql';

/**
 * Default tariffs created once at boot when the table is empty (design D11 / A1).
 * Fixed ids so a re-created database reproduces the same rows and any later reference
 * (e.g. a device seeded elsewhere pointing at `tariffId`) stays stable. The amounts are
 * the E2E plan's placeholder values — the operator sets the real figure from the panel,
 * and the seed never overwrites an existing row (see `biller-tariff.seeder.ts`).
 */
export const BILLER_DEFAULT_TARIFFS: BillerCreateTariffInput[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Tarifa anual',
    feeAmount: 120.0,
    feeMode: BillerTariffFeeModeEnum.ANNUAL,
    validFrom: '2026-01-01',
    validTo: null,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'Tarifa por uso',
    feeAmount: 2.0,
    feeMode: BillerTariffFeeModeEnum.PAY_PER_USE,
    validFrom: '2026-01-01',
    validTo: null,
  },
];
