/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-run-stage.aurora.yaml
 */
import {
  BillerCreateBillingRunStageInput,
  BillerUpdateBillingRunStageByIdInput,
  BillerUpdateBillingRunStagesInput,
} from '@api/graphql';

/**
 * Internal service payload types for BillerBillingRunStage — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BillerCreateBillingRunStagePayload = BillerCreateBillingRunStageInput & {
  jobsTotal?: number;
  jobsCompleted?: number;
  jobsFailed?: number;
  jobsPending?: number;
};

export type BillerUpdateBillingRunStageByIdPayload = BillerUpdateBillingRunStageByIdInput & {
  jobsTotal?: number;
  jobsCompleted?: number;
  jobsFailed?: number;
  jobsPending?: number;
};

export type BillerUpdateBillingRunStagesPayload = BillerUpdateBillingRunStagesInput & {
  jobsTotal?: number;
  jobsCompleted?: number;
  jobsFailed?: number;
  jobsPending?: number;
};
