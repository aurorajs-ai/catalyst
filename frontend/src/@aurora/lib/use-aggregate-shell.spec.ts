import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { gql } from 'graphql-tag';
import { of, throwError } from 'rxjs';

import { useAggregateShell } from './use-aggregate-shell';

const QUERY_FIND = gql`
  query FindTag($id: ID!) {
    iamFindTagById(id: $id) {
      id
      name
    }
  }
`;
const QUERY_PAGINATION = gql`
  query PaginateTags {
    iamPaginateTags {
      total
      count
      rows
    }
  }
`;
const CREATE = gql`
  mutation CreateTag($payload: CreateTagInput!) {
    iamCreateTag(payload: $payload) {
      id
    }
  }
`;
const UPDATE = gql`
  mutation UpdateTag($payload: UpdateTagInput!) {
    iamUpdateTagById(payload: $payload) {
      id
    }
  }
`;
const DELETE = gql`
  mutation DeleteTag($id: ID!) {
    iamDeleteTagById(id: $id) {
      id
    }
  }
`;

interface Tag {
  id: string;
  name: string;
}

const LIST_CONFIG = {
  queryPagination: QUERY_PAGINATION,
  paginationKey: 'iamPaginateTags',
  mutationDeleteObjectById: DELETE,
};

const DETAIL_CONFIG = {
  queryObject: QUERY_FIND,
  objectKey: 'iamFindTagById',
  mutationCreateObject: CREATE,
  mutationUpdateObject: UPDATE,
};

describe('useAggregateShell', () => {
  let apolloQuerySpy: ReturnType<typeof vi.fn>;
  let apolloMutateSpy: ReturnType<typeof vi.fn>;
  let injector: Injector;

  beforeEach(() => {
    apolloQuerySpy = vi
      .fn()
      .mockReturnValue(of({ data: { iamFindTagById: { id: '1', name: 'Tag A' } } }));
    apolloMutateSpy = vi.fn().mockReturnValue(of({ data: { id: '1' } }));

    injector = Injector.create({
      providers: [
        { provide: Apollo, useValue: { query: apolloQuerySpy, mutate: apolloMutateSpy } },
      ],
    });
  });

  function setup() {
    return runInInjectionContext(injector, () =>
      useAggregateShell<Tag>({ listConfig: LIST_CONFIG, detailConfig: DETAIL_CONFIG }),
    );
  }

  // ── Returned API ──────────────────────────────────────────────
  describe('returned API', () => {
    it('should return fetchForEdit function', () => {
      const shell = setup();
      expect(typeof shell.fetchForEdit).toBe('function');
    });

    it('should return save function', () => {
      const shell = setup();
      expect(typeof shell.save).toBe('function');
    });

    it('should return setInitial function', () => {
      const shell = setup();
      expect(typeof shell.setInitial).toBe('function');
    });

    it('should return initial signal defaulting to null', () => {
      const shell = setup();
      expect(typeof shell.initial).toBe('function');
      expect(shell.initial()).toBeNull();
    });

    it('should return loading signal defaulting to false', () => {
      const shell = setup();
      expect(typeof shell.loading).toBe('function');
      expect(shell.loading()).toBe(false);
    });

    it('should return error signal defaulting to null', () => {
      const shell = setup();
      expect(typeof shell.error).toBe('function');
      expect(shell.error()).toBeNull();
    });

    it('should re-expose the underlying useGraphqlList instance', () => {
      const shell = setup();
      expect(shell.list).toBeDefined();
      expect(typeof shell.list.paginate).toBe('function');
      expect(typeof shell.list.deleteById).toBe('function');
    });

    it('should re-expose the underlying useGraphqlDetail instance', () => {
      const shell = setup();
      expect(shell.detail).toBeDefined();
      expect(typeof shell.detail.findById).toBe('function');
      expect(typeof shell.detail.create).toBe('function');
      expect(typeof shell.detail.update).toBe('function');
    });
  });

  // ── fetchForEdit ─────────────────────────────────────────────
  describe('fetchForEdit', () => {
    it('should return the full aggregate via apollo.query', async () => {
      const shell = setup();
      const result = await shell.fetchForEdit('1');
      expect(result).toEqual({ id: '1', name: 'Tag A' });
      expect(apolloQuerySpy).toHaveBeenCalled();
    });

    it('should hydrate the initial signal with the fetched aggregate', async () => {
      const shell = setup();
      await shell.fetchForEdit('1');
      expect(shell.initial()).toEqual({ id: '1', name: 'Tag A' });
    });

    it('should clear the error signal on success', async () => {
      const shell = setup();
      await shell.fetchForEdit('1');
      expect(shell.error()).toBeNull();
    });

    it('should populate error signal when apollo.query fails', async () => {
      apolloQuerySpy.mockReturnValue(throwError(() => new Error('boom')));
      const shell = setup();
      await expect(shell.fetchForEdit('1')).rejects.toThrow('boom');
      expect(shell.error()).toEqual(new Error('boom'));
    });
  });

  // ── save ─────────────────────────────────────────────────────
  describe('save', () => {
    it('should call apollo.mutate with the create mutation when mode is new', async () => {
      const shell = setup();
      await shell.save({ id: '1', name: 'New Tag' }, 'new');

      expect(apolloMutateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ mutation: CREATE }),
      );
    });

    it('should call apollo.mutate with the update mutation when mode is edit', async () => {
      const shell = setup();
      await shell.save({ id: '1', name: 'Updated' }, 'edit');

      expect(apolloMutateSpy).toHaveBeenCalledWith(
        expect.objectContaining({ mutation: UPDATE }),
      );
    });

    it('should clear the error signal on success', async () => {
      const shell = setup();
      await shell.save({ id: '1', name: 'Tag' }, 'edit');
      expect(shell.error()).toBeNull();
    });

    it('should populate error signal when the mutation fails', async () => {
      apolloMutateSpy.mockReturnValue(throwError(() => new Error('server down')));
      const shell = setup();
      await expect(shell.save({ id: '1', name: 'Tag' }, 'edit')).rejects.toThrow(
        'server down',
      );
      expect(shell.error()).toEqual(new Error('server down'));
    });

    it('should clear a previous error after a successful save', async () => {
      apolloMutateSpy.mockReturnValueOnce(throwError(() => new Error('first fail')));
      const shell = setup();
      await expect(shell.save({ id: '1', name: 'Tag' }, 'edit')).rejects.toThrow();
      expect(shell.error()).not.toBeNull();

      apolloMutateSpy.mockReturnValueOnce(of({ data: { id: '1' } }));
      await shell.save({ id: '1', name: 'Tag' }, 'edit');
      expect(shell.error()).toBeNull();
    });
  });

  // ── setInitial ───────────────────────────────────────────────
  describe('setInitial', () => {
    it('should update the initial signal with the passed value', () => {
      const shell = setup();
      shell.setInitial({ id: '42', name: 'Hydrated' });
      expect(shell.initial()).toEqual({ id: '42', name: 'Hydrated' });
    });

    it('should accept null to reset', () => {
      const shell = setup();
      shell.setInitial({ id: '1', name: 'Tag' });
      shell.setInitial(null);
      expect(shell.initial()).toBeNull();
    });
  });

  // ── composite loading ────────────────────────────────────────
  describe('composite loading', () => {
    it('should be false after a completed fetchForEdit', async () => {
      const shell = setup();
      await shell.fetchForEdit('1');
      expect(shell.loading()).toBe(false);
    });

    it('should be false after a completed save', async () => {
      const shell = setup();
      await shell.save({ id: '1', name: 'Tag' }, 'edit');
      expect(shell.loading()).toBe(false);
    });
  });
});
