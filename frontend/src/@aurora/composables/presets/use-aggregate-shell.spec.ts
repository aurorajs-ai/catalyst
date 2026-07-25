/**
 * Contract tests for `useAggregateShell.save()` — specifically that an
 * optional `headers` argument is forwarded down to the underlying
 * `detail.create` / `detail.update` calls, which in turn pass it as Apollo
 * mutation `context.headers` (see `mutate-create.ts` / `mutate-update.ts`).
 *
 * This exists so a translation-editing form can send `Content-Language:
 * <iso6392>` on the create/update mutation and hit the correct locale's
 * companion row (catalyst-langs D6/D7). Without forwarding, the header is
 * silently dropped and the write always targets the base locale.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { gql } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { useAggregateShell } from './use-aggregate-shell';

const FIND_BY_ID_QUERY = gql`
  query FindCountry($id: String!) {
    findCountry(id: $id) {
      id
      name
    }
  }
`;
const CREATE_MUTATION = gql`
  mutation CreateCountry($payload: JSON!) {
    createCountry(payload: $payload)
  }
`;
const UPDATE_MUTATION = gql`
  mutation UpdateCountry($payload: JSON!) {
    updateCountry(payload: $payload)
  }
`;
const PAGINATE_QUERY = gql`
  query PaginateCountry($query: JSON) {
    paginateCountry(query: $query) {
      rows
      count
      total
    }
  }
`;
const DELETE_MUTATION = gql`
  mutation DeleteCountry($id: String!) {
    deleteCountry(id: $id)
  }
`;

interface CapturedMutation {
  context?: { headers?: Record<string, string> };
}

function makeApolloMock() {
  const mutations: CapturedMutation[] = [];
  const apolloMock = {
    query: () => of({ data: { paginateCountry: { rows: [], count: 0, total: 0 } } }),
    mutate: (options: CapturedMutation) => {
      mutations.push(options);
      return of({ data: {} });
    },
  };
  return { apolloMock, mutations };
}

interface Country {
  id: string;
  name: string;
}

function setup() {
  const { apolloMock, mutations } = makeApolloMock();
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
  const shell = TestBed.runInInjectionContext(() =>
    useAggregateShell<Country>({
      detailConfig: {
        queryObject: FIND_BY_ID_QUERY,
        objectKey: 'findCountry',
        mutationCreateObject: CREATE_MUTATION,
        mutationUpdateObject: UPDATE_MUTATION,
      },
      listConfig: {
        queryPagination: PAGINATE_QUERY,
        paginationKey: 'paginateCountry',
        mutationDeleteObjectById: DELETE_MUTATION,
      },
    }),
  );
  return { shell, mutations };
}

describe('useAggregateShell — excludedOperations (static-graphql-documents R1 follow-up)', () => {
  // `mutationCreateObject`/`mutationUpdateObject`/`mutationDeleteObjectById`
  // are optional now — the codegen omits them entirely when the backend
  // doesn't implement `create`/`updateById`/`deleteById` (excludedOperations).
  // A generated module with `create` excluded literally cannot reach
  // `save(value, 'new')` (no /new route, no New button) — but the config
  // TYPE must still compile, and `save`/`deleteById` must fail LOUDLY rather
  // than crash on `undefined is not a function` if ever called anyway.
  function setupWithoutCreate() {
    const { apolloMock, mutations } = makeApolloMock();
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
    const shell = TestBed.runInInjectionContext(() =>
      useAggregateShell<Country>({
        detailConfig: {
          queryObject: FIND_BY_ID_QUERY,
          objectKey: 'findCountry',
          mutationUpdateObject: UPDATE_MUTATION,
        },
        listConfig: {
          queryPagination: PAGINATE_QUERY,
          paginationKey: 'paginateCountry',
          mutationDeleteObjectById: DELETE_MUTATION,
        },
      }),
    );
    return { shell, mutations };
  }

  function setupWithoutDelete() {
    const { apolloMock, mutations } = makeApolloMock();
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
    const shell = TestBed.runInInjectionContext(() =>
      useAggregateShell<Country>({
        detailConfig: {
          queryObject: FIND_BY_ID_QUERY,
          objectKey: 'findCountry',
          mutationCreateObject: CREATE_MUTATION,
          mutationUpdateObject: UPDATE_MUTATION,
        },
        listConfig: {
          queryPagination: PAGINATE_QUERY,
          paginationKey: 'paginateCountry',
        },
      }),
    );
    return { shell, mutations };
  }

  it('save(value, "new") throws a descriptive error when mutationCreateObject is absent (create excluded)', async () => {
    const { shell, mutations } = setupWithoutCreate();

    await expect(shell.save({ id: '1', name: 'Spain' }, 'new')).rejects.toThrow(/create/i);
    expect(mutations).toHaveLength(0);
  });

  it('save(value, "edit") still works normally when mutationCreateObject is absent (create excluded, edit is not)', async () => {
    const { shell, mutations } = setupWithoutCreate();

    await shell.save({ id: '1', name: 'España' }, 'edit');

    expect(mutations).toHaveLength(1);
  });

  it('list.deleteById is undefined when mutationDeleteObjectById is absent (deleteById excluded)', () => {
    const { shell } = setupWithoutDelete();

    expect(shell.list.deleteById).toBeUndefined();
  });
});

describe('useAggregateShell.save() — Content-Language header forwarding', () => {
  it('forwards headers to detail.create on new mode', async () => {
    const { shell, mutations } = setup();

    await shell.save({ id: '1', name: 'Spain' }, 'new', { 'Content-Language': 'spa' });

    expect(mutations).toHaveLength(1);
    expect(mutations[0].context?.headers).toEqual({ 'Content-Language': 'spa' });
  });

  it('forwards headers to detail.update on edit mode', async () => {
    const { shell, mutations } = setup();

    await shell.save({ id: '1', name: 'España' }, 'edit', { 'Content-Language': 'spa' });

    expect(mutations).toHaveLength(1);
    expect(mutations[0].context?.headers).toEqual({ 'Content-Language': 'spa' });
  });

  it('omits headers when none are passed (backward compatible)', async () => {
    const { shell, mutations } = setup();

    await shell.save({ id: '1', name: 'France' }, 'new');

    expect(mutations).toHaveLength(1);
    expect(mutations[0].context?.headers).toBeUndefined();
  });
});
