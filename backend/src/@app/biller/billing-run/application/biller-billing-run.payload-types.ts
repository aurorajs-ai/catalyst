/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run.aurora.yaml
 */
import {
  BillerBillingRunStateEnum,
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
  period?: string;
  billingCycleId?: string;
  reservedPeriod?: string;
  state?: BillerBillingRunStateEnum;
  launchedByAccountId?: string;
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  failureReason?: string;
  startedAt?: string;
  finishedAt?: string;
  cancelledAt?: string;
};

export type BillerUpdateBillingRunByIdPayload = BillerUpdateBillingRunByIdInput & {
  period?: string;
  billingCycleId?: string;
  reservedPeriod?: string;
  state?: BillerBillingRunStateEnum;
  launchedByAccountId?: string;
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  failureReason?: string;
  startedAt?: string;
  finishedAt?: string;
  cancelledAt?: string;
};

export type BillerUpdateBillingRunsPayload = BillerUpdateBillingRunsInput & {
  period?: string;
  billingCycleId?: string;
  reservedPeriod?: string;
  state?: BillerBillingRunStateEnum;
  launchedByAccountId?: string;
  customersTotal?: number;
  customersOk?: number;
  customersFailed?: number;
  invoicesCreated?: number;
  parameters?: any;
  failureReason?: string;
  startedAt?: string;
  finishedAt?: string;
  cancelledAt?: string;
};
