export interface FetchVariables {
  readonly query?: Record<string, unknown>;
  readonly constraint?: Record<string, unknown>;
  readonly headers?: Record<string, string>;
}

export interface FindByIdVariables {
  readonly constraint?: Record<string, unknown>;
  readonly headers?: Record<string, string>;
}
