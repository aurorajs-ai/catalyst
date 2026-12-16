/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import {
  FixtureCreateStatefulItemInput,
  FixtureUpdateStatefulItemByIdInput,
  FixtureUpdateStatefulItemsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for FixtureStatefulItem — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type FixtureCreateStatefulItemPayload = FixtureCreateStatefulItemInput & {
  stateId?: string;
  quantity?: number;
  photo?: any;
};

export type FixtureUpdateStatefulItemByIdPayload = FixtureUpdateStatefulItemByIdInput & {
  stateId?: string;
  quantity?: number;
  photo?: any;
};

export type FixtureUpdateStatefulItemsPayload = FixtureUpdateStatefulItemsInput & {
  stateId?: string;
  quantity?: number;
  photo?: any;
};
