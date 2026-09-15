/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import {
  BillerCreateChargeInput,
  BillerUpdateChargeByIdInput,
  BillerUpdateChargesInput,
} from '@api/graphql';

/**
 * Internal service payload types for BillerCharge — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BillerCreateChargePayload = BillerCreateChargeInput & {
  billedAt?: string;
  billedByBillingRunId?: string;
};

export type BillerUpdateChargeByIdPayload = BillerUpdateChargeByIdInput & {
  billedAt?: string;
  billedByBillingRunId?: string;
};

export type BillerUpdateChargesPayload = BillerUpdateChargesInput & {
  billedAt?: string;
  billedByBillingRunId?: string;
};
