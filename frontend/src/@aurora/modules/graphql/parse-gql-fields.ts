import type { DocumentNode } from 'graphql';
import gql from 'graphql-tag';

/**
 * Replaces the `#FIELDS` placeholder in a GraphQL operation with the given
 * field selection.
 *
 * F4 note: the Sequelize-era variant also scanned the query statements for an
 * `attributes` key to override the selection. The Aurora Query DSL carries no
 * `attributes` (ORM-specific keys were removed from the wire contract and the
 * server-side whitelist validator rejects them), so that branch was dead code
 * and was removed with the port.
 */
export const parseGqlFields = (graphqlStatement: DocumentNode, fields: string): DocumentNode => {
  const source = graphqlStatement.loc?.source.body ?? '';

  return gql`
    ${source.replace('#FIELDS', fields)}
  `;
};
