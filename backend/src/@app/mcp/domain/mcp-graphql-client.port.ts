export interface McpGraphqlResult {
  data?: Record<string, unknown> | null;
  errors?: Array<{ message: string }>;
}

/** Runs a GraphQL operation on this backend as the caller. */
export interface McpGraphqlClient {
  execute(input: {
    query: string;
    variables: Record<string, unknown>;
    /** The caller's `Authorization` header, forwarded untouched. */
    authorization: string;
  }): Promise<McpGraphqlResult>;
}
