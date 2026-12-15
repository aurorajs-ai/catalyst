/** An item in the list: just what a row shows. */
export interface ItemSummary {
  id: string;
  code: string;
  channel: string | null;
}

export interface ItemPage {
  items: ItemSummary[];
  /** Every item in `ERROR`, not only the ones on this page. */
  total: number;
}

export interface ItemRecord extends ItemSummary {
  /** False once someone else resolved it: the server would refuse the action. */
  inError: boolean;
}

export interface ResolveInput {
  id: string;
  quantity: number;
  photo: File;
}

export type ResolveOutcome =
  | { kind: 'resolved' }
  /** The server refused: its own explanation, already translated. */
  | { kind: 'rejected'; message: string }
  /** The request did not reach the server, or its answer did not come back. */
  | { kind: 'offline' };

/**
 * What the reference process asks of the server. Reads reject when they fail, so a page shows its
 * error and a retry; `resolve` answers an outcome, because its failure must keep the form.
 */
export abstract class ItemResolutionApi {
  abstract listPage(page: { offset: number; limit: number }): Promise<ItemPage>;
  /** `null` when the item does not exist (any longer). */
  abstract find(id: string): Promise<ItemRecord | null>;
  abstract resolve(input: ResolveInput): Promise<ResolveOutcome>;
}
