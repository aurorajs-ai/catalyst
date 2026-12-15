import {
  ItemPage,
  ItemRecord,
  ItemResolutionApi,
  ResolveInput,
  ResolveOutcome,
} from '../item-resolution.api';

/** A server in memory: the items in `ERROR`, and what a resolution does to them. */
export class InMemoryItemResolutionApi extends ItemResolutionApi {
  records = new Map<string, ItemRecord>();
  /** Outcome of the next `resolve`; the default is the server accepting it. */
  nextResolve: ResolveOutcome | Promise<ResolveOutcome> | null = null;
  readFailure: Error | null = null;
  /** Holds each read until released, to put an answer after the user moved on. */
  gate: Promise<void> | null = null;

  readonly listCalls: Array<{ offset: number; limit: number }> = [];
  readonly findCalls: string[] = [];
  readonly resolveCalls: ResolveInput[] = [];

  constructor(items: Array<{ id: string; code: string; channel?: string | null }> = []) {
    super();
    for (const item of items) {
      this.records.set(item.id, {
        id: item.id,
        code: item.code,
        channel: item.channel ?? null,
        inError: true,
      });
    }
  }

  override async listPage(page: { offset: number; limit: number }): Promise<ItemPage> {
    this.listCalls.push(page);
    await this.gate;
    if (this.readFailure) throw this.readFailure;
    const inError = [...this.records.values()].filter((record) => record.inError);
    return {
      items: inError
        .slice(page.offset, page.offset + page.limit)
        .map(({ id, code, channel }) => ({ id, code, channel })),
      total: inError.length,
    };
  }

  override async find(id: string): Promise<ItemRecord | null> {
    this.findCalls.push(id);
    await this.gate;
    if (this.readFailure) throw this.readFailure;
    const record = this.records.get(id);
    return record ? { ...record } : null;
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
