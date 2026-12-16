import {
  ItemPage,
  ItemRecord,
  ItemResolutionApi,
  ResolveInput,
  ResolveOutcome,
} from '../item-resolution.api';

/** A server in memory: the items in `ERROR`, and what a resolution does to them. */
export class InMemoryItemResolutionApi extends ItemResolutionApi {
  records = new Map<string, ItemRecord & { rowId: number }>();
  /** Outcome of the next `resolve`; the default is the server accepting it. */
  nextResolve: ResolveOutcome | Promise<ResolveOutcome> | null = null;
  readFailure: Error | null = null;
  /** Holds each read until released, to put an answer after the user moved on. */
  gate: Promise<void> | null = null;

  readonly listCalls: Array<{ after: number | null; limit: number }> = [];
  readonly findCalls: string[] = [];
  readonly resolveCalls: ResolveInput[] = [];

  constructor(items: Array<{ id: string; code: string; channel?: string | null }> = []) {
    super();
    for (const [index, item] of items.entries()) {
      this.records.set(item.id, {
        // With gaps, as after deletions: a position in the list never works as a row id
        rowId: index * 10 + 7,
        id: item.id,
        code: item.code,
        channel: item.channel ?? null,
        inError: true,
      });
    }
  }

  override async listPage(page: { after: number | null; limit: number }): Promise<ItemPage> {
    this.listCalls.push(page);
    await this.gate;
    if (this.readFailure) throw this.readFailure;
    const remaining = [...this.records.values()]
      .filter((record) => record.inError && record.rowId > (page.after ?? 0))
      .sort((a, b) => a.rowId - b.rowId);
    return {
      items: remaining
        .slice(0, page.limit)
        .map(({ id, code, channel, rowId }) => ({ id, code, channel, rowId })),
      hasMore: remaining.length > page.limit,
    };
  }

  override async find(id: string): Promise<ItemRecord | null> {
    this.findCalls.push(id);
    await this.gate;
    if (this.readFailure) throw this.readFailure;
    const record = this.records.get(id);
    return record
      ? { id: record.id, code: record.code, channel: record.channel, inError: record.inError }
      : null;
  }

  override async resolve(input: ResolveInput): Promise<ResolveOutcome> {
    this.resolveCalls.push(input);
    const outcome = (await this.nextResolve) ?? { kind: 'resolved' };
    if (outcome.kind === 'resolved') {
      const record = this.records.get(input.id);
      if (record) this.records.set(input.id, { ...record, inError: false });
    }
    return outcome;
  }
}
