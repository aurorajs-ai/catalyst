import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize } from 'rxjs';

export function useGraphqlUpdate(mutation: DocumentNode) {
  const apollo = inject(Apollo);
  const loading = signal(false);

  function update(payload: Record<string, unknown>, headers?: Record<string, string>) {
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
    update,
    loading: loading.asReadonly(),
  };
}
