import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { gql } from 'graphql-tag';
import { of } from 'rxjs';
import { useGraphqlDetail } from './use-graphql-detail';

const QUERY = gql`
  query FindTag($id: ID!) {
    iamFindTagById(id: $id) {
      id
      name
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

interface Tag {
  id: string;
  name: string;
}

const CONFIG = {
  queryObject: QUERY,
  objectKey: 'iamFindTagById',
  mutationCreateObject: CREATE,
  mutationUpdateObject: UPDATE,
};

describe('useGraphqlDetail', () => {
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
    return runInInjectionContext(injector, () => useGraphqlDetail<Tag>(CONFIG));
  }

  // ── Returned API ──────────────────────────────────────────────
  describe('returned API', () => {
    it('should return findById function', () => {
      const detail = setup();
      expect(typeof detail.findById).toBe('function');
    });

    it('should return create function', () => {
      const detail = setup();
      expect(typeof detail.create).toBe('function');
    });

    it('should return update function', () => {
      const detail = setup();
      expect(typeof detail.update).toBe('function');
    });

    it('should return item signal', () => {
      const detail = setup();
      expect(typeof detail.item).toBe('function');
      expect(detail.item()).toBeNull();
    });

    it('should return lastPayload signal', () => {
      const detail = setup();
      expect(typeof detail.lastPayload).toBe('function');
      expect(detail.lastPayload()).toBeNull();
    });

    it('should return loading signal', () => {
      const detail = setup();
      expect(typeof detail.loading).toBe('function');
      expect(detail.loading()).toBe(false);
    });
  });

  // ── findById ──────────────────────────────────────────────────
  describe('findById', () => {
    it('should call apollo.query and return the item', () => {
      const detail = setup();
      let result: Tag | null = null;
      detail.findById('1').subscribe((r) => (result = r));
      expect(result).toEqual({ id: '1', name: 'Tag A' });
    });

    it('should update the item signal', () => {
      const detail = setup();
      detail.findById('1').subscribe();
      expect(detail.item()).toEqual({ id: '1', name: 'Tag A' });
    });

    it('should set loading to false after completion', () => {
      const detail = setup();
      detail.findById('1').subscribe();
      expect(detail.loading()).toBe(false);
    });
  });

  // ── create ────────────────────────────────────────────────────
  describe('create', () => {
    it('should call apollo.mutate with the create mutation', () => {
      const detail = setup();
      detail.create({ id: '1', name: 'New Tag' }).subscribe();

      expect(apolloMutateSpy).toHaveBeenCalledWith({
        mutation: CREATE,
        variables: { payload: { id: '1', name: 'New Tag' } },
        context: { headers: undefined },
      });
    });

    it('should generate UUID when id is empty', () => {
      const detail = setup();
      detail.create({ id: '', name: 'New Tag' }).subscribe();

      const calledPayload = apolloMutateSpy.mock.calls[0][0].variables.payload;
      expect(calledPayload.id).toBeDefined();
      expect(calledPayload.id).not.toBe('');
    });

    it('should update lastPayload signal', () => {
      const detail = setup();
      detail.create({ id: 'abc', name: 'New Tag' }).subscribe();
      expect(detail.lastPayload()?.['id']).toBe('abc');
      expect(detail.lastPayload()?.['name']).toBe('New Tag');
    });

    it('should set loading to false after completion', () => {
      const detail = setup();
      detail.create({ id: '1', name: 'New Tag' }).subscribe();
      expect(detail.loading()).toBe(false);
    });
  });

  // ── update ────────────────────────────────────────────────────
  describe('update', () => {
    it('should call apollo.mutate with the update mutation', () => {
      const detail = setup();
      detail.update({ id: '1', name: 'Updated Tag' }).subscribe();

      expect(apolloMutateSpy).toHaveBeenCalledWith({
        mutation: UPDATE,
        variables: { payload: { id: '1', name: 'Updated Tag' } },
        context: { headers: undefined },
      });
    });

    it('should set loading to false after completion', () => {
      const detail = setup();
      detail.update({ id: '1', name: 'Updated Tag' }).subscribe();
      expect(detail.loading()).toBe(false);
    });
  });

  // ── Composite loading ─────────────────────────────────────────
  describe('composite loading', () => {
    it('should be false when no operations are in progress', () => {
      const detail = setup();
      expect(detail.loading()).toBe(false);
    });

    it('should be false after all operations complete', () => {
      const detail = setup();
      detail.findById('1').subscribe();
      detail.create({ id: '1', name: 'Tag' }).subscribe();
      detail.update({ id: '1', name: 'Tag' }).subscribe();
      expect(detail.loading()).toBe(false);
    });
  });
});
