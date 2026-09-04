import { BillerCreateTariffInput, BillerTariffFeeModeEnum } from '@api/graphql';

/**
 * Fixed-id default tariffs so a re-created database reproduces the same rows and any later
 * reference (e.g. a device seeded elsewhere pointing at `tariffId`) stays stable.
 * `biller-tariff.seeder.ts` creates each one only when its row is still missing, never
 * touching an existing row — so a database that already holds an earlier default amount is
 * unaffected by this constant and must be refreshed by hand (delete the row, or edit the
 * amount from the panel).
 *
 * The annual amount, `15.00`, is the figure the example invoice prints as "Cuota de Servicio"
 * (PRD acceptance criterion CA-11); the pay-per-use amount, `2.00`, is unchanged from the
 * original placeholder. Both amounts already include any discount, per the client's own
 * statement that a tariff IS the promotion (`simplify-biller-tariff-model`, design D8).
 */
export const BILLER_DEFAULT_TARIFFS: BillerCreateTariffInput[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'ANNUAL-STD',
    name: 'Tarifa anual',
    feeAmount: 15.0,
    feeMode: BillerTariffFeeModeEnum.ANNUAL,
    validFrom: '2026-01-01',
    validTo: null,
    isActive: true,
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    code: 'PAY-PER-USE-STD',
    name: 'Tarifa por uso',
    feeAmount: 2.0,
    feeMode: BillerTariffFeeModeEnum.PAY_PER_USE,
    validFrom: '2026-01-01',
    validTo: null,
    isActive: true,
  },
];
