import { inject, Injectable } from '@angular/core';
import { CombinedGraphQLErrors, ServerError, ServerParseError } from '@apollo/client/errors';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import {
  ItemListEntry,
  ItemPage,
  ItemRecord,
  ItemResolutionApi,
  ResolveInput,
  ResolveOutcome,
} from './item-resolution.api';
import {
  errorStateQuery,
  findQuery,
  paginateQuery,
  resolveMutation,
} from './item-resolution.graphql';

const ENTITY_TYPE = 'FixtureStatefulItem';
const STATE_FIELD = 'stateId';
const ERROR_STATE_CODE = 'ERROR';

/** The caller explains a failed resolution next to the form, so the global toast stays quiet. */
const RESOLVE_CONTEXT = {
  handledByCaller: true,
  // The server refuses multipart requests without it (protection against cross-site uploads)
  headers: { 'Apollo-Require-Preflight': 'true' },
} as const;

@Injectable()
export class ApolloItemResolutionApi extends ItemResolutionApi {
  private readonly apollo = inject(Apollo);
  private readonly transloco = inject(TranslocoService);

  /** The id of the `ERROR` state never changes while the application runs: asked once. */
  private errorStateId: Promise<string> | null = null;

  async listPage({ after, limit }: { after: number | null; limit: number }): Promise<ItemPage> {
    const stateId = await this.findErrorStateId();
    const result = await firstValueFrom(
      this.apollo.query({
        query: paginateQuery,
        variables: {
          query: {
            where: {
              stateId: { eq: stateId },
              ...(after === null ? {} : { rowId: { gt: after } }),
            },
            order: [{ field: 'rowId', dir: 'asc' }],
            limit,
          },
        },
      }),
    );
    if (result.error) throw result.error;

    const pagination = result.data?.fixturePaginateStatefulItems;
    if (!pagination) throw new Error('The server returned no page of items.');
    // `count` applies the filter, which excludes what was already read; `total` is the whole table
    const rows = pagination.rows as ItemListEntry[];
    return {
      hasMore: pagination.count > rows.length,
      items: rows.map(({ id, code, channel, rowId }) => ({
        id,
        code,
        channel: channel ?? null,
        rowId: Number(rowId),
      })),
    };
  }

  async find(id: string): Promise<ItemRecord | null> {
    const stateId = await this.findErrorStateId();
    const result = await firstValueFrom(this.apollo.query({ query: findQuery, variables: { id } }));
    if (result.error && !this.isNotFound(result.error)) throw result.error;

    const item = result.data?.fixtureFindStatefulItemById;
    return item
      ? {
          id: item.id,
          code: item.code,
          channel: item.channel ?? null,
          inError: item.stateId === stateId,
        }
      : null;
  }

  async resolve(input: ResolveInput): Promise<ResolveOutcome> {
    try {
      const result = await firstValueFrom(
        this.apollo.mutate({
          mutation: resolveMutation,
          variables: { payload: input },
          errorPolicy: 'all',
          context: RESOLVE_CONTEXT,
        }),
      );
      if (!result.error) return { kind: 'resolved' };
      return this.classify(result.error);
    } catch (error) {
      return this.classify(error);
    }
  }

  private findErrorStateId(): Promise<string> {
    this.errorStateId ??= this.readErrorStateId().catch((error: unknown) => {
      this.errorStateId = null;
      throw error;
    });
    return this.errorStateId;
  }

  private async readErrorStateId(): Promise<string> {
    const result = await firstValueFrom(
      this.apollo.query({
        query: errorStateQuery,
        variables: {
          query: {
            where: {
              code: { eq: ERROR_STATE_CODE },
              machine: { entityType: { eq: ENTITY_TYPE }, field: { eq: STATE_FIELD } },
            },
          },
        },
      }),
    );
    if (result.error) throw result.error;
    const state = result.data?.automationFindStateMachineState;
    if (!state) throw new Error(`The state ${ERROR_STATE_CODE} of ${ENTITY_TYPE} does not exist.`);
    return state.id;
  }

  private isNotFound(error: unknown): boolean {
    return (
      CombinedGraphQLErrors.is(error) &&
      error.errors.every((entry) => {
        const original = entry.extensions?.['originalError'];
        return (
          typeof original === 'object' &&
          original !== null &&
          (original as { statusCode?: unknown }).statusCode === 404
        );
      })
    );
  }

  /**
   * An answer of the server, however bad, is a refusal; anything else never reached it. The
   * server's own explanation is shown when it sends one: a plain English text, or a key the
   * application translates.
   */
  private classify(error: unknown): ResolveOutcome {
    if (CombinedGraphQLErrors.is(error)) {
      const messages = error.errors.map((entry) => this.explain(entry));
      return { kind: 'rejected', message: messages.join(' ') };
    }
    if (ServerError.is(error) || ServerParseError.is(error)) {
      return { kind: 'rejected', message: this.transloco.translate('SomethingWentWrong') };
    }
    return { kind: 'offline' };
  }

  /**
   * The text the application has for the key of the server, else the server's own text: its messages
   * are plain English that reads fine, so an untranslated key loses nothing.
   */
  private explain(entry: { message: string; extensions?: Record<string, unknown> }): string {
    const original = entry.extensions?.['originalError'];
    if (typeof original !== 'object' || original === null) {
      return this.transloco.translate('SomethingWentWrong');
    }
    const { translation, params, message } = original as {
      translation?: unknown;
      params?: Record<string, unknown>;
      message?: unknown;
    };
    if (typeof translation === 'string') {
      const text = this.transloco.translate(translation, params);
      if (text !== translation) return text;
    }
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.filter((m) => typeof m === 'string').join(', ');
    return this.transloco.translate('SomethingWentWrong');
  }
}
