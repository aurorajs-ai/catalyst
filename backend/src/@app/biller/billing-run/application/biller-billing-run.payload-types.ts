/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import {
  BillerCreateBillingRunInput,
  BillerUpdateBillingRunByIdInput,
  BillerUpdateBillingRunsInput,
} from '@api/graphql';

/**
 * Internal service payload types for BillerBillingRun — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BillerCreateBillingRunPayload = BillerCreateBillingRunInput & {
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  reservedPeriod?: string;
};

export type BillerUpdateBillingRunByIdPayload = BillerUpdateBillingRunByIdInput & {
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  reservedPeriod?: string;
};

export type BillerUpdateBillingRunsPayload = BillerUpdateBillingRunsInput & {
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  reservedPeriod?: string;
};
