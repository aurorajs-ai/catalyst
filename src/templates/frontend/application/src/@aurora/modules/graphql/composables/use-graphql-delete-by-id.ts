import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize } from 'rxjs';

export function useGraphqlDeleteById(mutation: DocumentNode) {
  const apollo = inject(Apollo);
  const loading = signal(false);

  function deleteById(id: string, headers?: Record<string, string>) {
    loading.set(true);
    return apollo
      .mutate<Record<string, unknown>>({
        mutation,
        variables: { id },
        context: { headers } as DefaultContext,
      })
      .pipe(finalize(() => loading.set(false)));
  }

  return {
    deleteById,
    loading: loading.asReadonly(),
  };
}
