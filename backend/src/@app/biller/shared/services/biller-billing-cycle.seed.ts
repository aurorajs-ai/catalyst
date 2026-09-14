import { BillerCreateBillingCycleInput } from '@api/graphql';

/**
 * Fixed-id default billing cycles (design D6): `C01` is the CRM cycle already present in the
 * delivered dataset, and `GENERAL` is the destination for every customer whose CRM cycle is
 * unknown. Both ids are the ones the migration's backfill writes directly onto
 * `biller_customer.billing_cycle_id` / `biller_billing_run.billing_cycle_id`, so they must
 * never change. `biller-billing-cycle.seeder.ts` creates each one only when its row is still
 * missing, per `BR-BILLER-004`'s per-row presence check — an operator's edited name or
 * `isActive` flag survives a restart untouched.
 */
export const BILLER_DEFAULT_BILLING_CYCLES: BillerCreateBillingCycleInput[] = [
  {
    id: '55555555-5555-4555-8555-555555555555',
    code: 'C01',
    name: 'Ciclo C01',
    isActive: true,
  },
  {
    id: '66666666-6666-4666-8666-666666666666',
    code: 'GENERAL',
    name: 'Ciclo general',
    isActive: true,
  },
];
