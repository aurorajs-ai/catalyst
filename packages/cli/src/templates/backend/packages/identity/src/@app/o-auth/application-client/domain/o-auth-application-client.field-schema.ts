/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application-client.module.yaml
 */
import { OAuthApplicationFieldSchema } from '@app/o-auth/application/domain/index.js';
import { OAuthClientFieldSchema } from '@app/o-auth/client/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';

/**
 * Field schema for OAuthApplicationClient, derived from blueprint/o-auth/application-client.module.yaml.
 * Used by @Sanitize decorator, @Format decorator and @ApplySchema decorator.
 */
export const OAuthApplicationClientFieldSchema: FieldSchema[] = [
  {
    name: 'applicationId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'application',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthApplicationFieldSchema,
  },
  {
    name: 'clientId',
    type: 'id',
    nullable: false,
    maxLength: 36,
  },
  {
    name: 'client',
    type: 'relation',
    cardinality: 'one',
    target: () => OAuthClientFieldSchema,
  },
];
