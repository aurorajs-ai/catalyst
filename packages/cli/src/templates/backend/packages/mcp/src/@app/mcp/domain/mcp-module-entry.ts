/** What `hasMcp: true` makes the generator emit for a module: what the field schema cannot hold. */
export interface McpModuleEntry {
  aggregateName: string;
  description: string;
  /** `<bc>/<module>`, the identifier the tools take. */
  id: string;
  /** Name of the generated GraphQL paginate query. */
  paginateOperation: string;
  /** Read permission, `<bc>.<module>.get`. */
  permission: string;
}
