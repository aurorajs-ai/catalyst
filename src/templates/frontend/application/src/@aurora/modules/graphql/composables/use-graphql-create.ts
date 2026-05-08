import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize } from 'rxjs';

export function useGraphqlCreate(mutation: DocumentNode) {
  const apollo = inject(Apollo);
  const loading = signal(false);
  const lastPayload = signal<Record<string, unknown> | null>(null);

  function create(payload: Record<string, unknown>, headers?: Record<string, string>) {
    if ('id' in payload && !payload['id']) {
      payload = { ...payload, id: crypto.randomUUID() };
    }
    lastPayload.set(payload);
    loading.set(true);
    return apollo
      .mutate<Record<string, unknown>>({
        mutation,
        variables: { payload },
        context: { headers } as DefaultContext,
      })
      .pipe(finalize(() => loading.set(false)));
  }

  return {
    create,
    loading: loading.asReadonly(),
    lastPayload: lastPayload.asReadonly(),
  };
}
