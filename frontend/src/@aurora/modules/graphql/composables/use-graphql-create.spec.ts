import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { gql } from 'graphql-tag';
import { of } from 'rxjs';
import { useGraphqlCreate } from './use-graphql-create';

const MOCK_MUTATION = gql`
  mutation CreateTag($payload: CreateTagInput!) {
    createTag(payload: $payload) {
      id
      name
    }
  }
`;

describe('useGraphqlCreate', () => {
  let apolloMutateSpy: ReturnType<typeof vi.fn>;
  let injector: Injector;

  beforeEach(() => {
    apolloMutateSpy = vi
      .fn()
      .mockReturnValue(of({ data: { createTag: { id: '1', name: 'Tag' } } }));

    injector = Injector.create({
      providers: [{ provide: Apollo, useValue: { mutate: apolloMutateSpy } }],
    });
  });

  function setup() {
    return runInInjectionContext(injector, () => useGraphqlCreate(MOCK_MUTATION));
  }

  // ── Initial state ─────────────────────────────────────────────
  describe('initial state', () => {
    it('should return loading as false', () => {
      const { loading } = setup();
      expect(loading()).toBe(false);
    });

    it('should return lastPayload as null', () => {
      const { lastPayload } = setup();
      expect(lastPayload()).toBeNull();
    });

    it('should return a create function', () => {
      const { create } = setup();
      expect(typeof create).toBe('function');
    });
  });

  // ── UUID generation ───────────────────────────────────────────
  describe('UUID generation', () => {
    it('should generate a UUID when id is empty string', () => {
      const { create, lastPayload } = setup();
      create({ id: '', name: 'Tag' }).subscribe();
      expect(lastPayload()?.['id']).toBeDefined();
      expect(lastPayload()?.['id']).not.toBe('');
    });

    it('should generate a valid UUID v4 format', () => {
      const { create, lastPayload } = setup();
      create({ id: '', name: 'Tag' }).subscribe();
      const id = lastPayload()?.['id'] as string;
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });

    it('should preserve existing id when provided', () => {
      const { create, lastPayload } = setup();
      create({ id: 'existing-id', name: 'Tag' }).subscribe();
      expect(lastPayload()?.['id']).toBe('existing-id');
    });

    it('should not add id when payload has no id property', () => {
      const { create, lastPayload } = setup();
      create({ name: 'Tag' }).subscribe();
      expect('id' in (lastPayload() ?? {})).toBe(false);
      expect(lastPayload()?.['name']).toBe('Tag');
    });

    it('should not mutate the original payload', () => {
      const { create } = setup();
      const original = { id: '', name: 'Tag' };
      create(original).subscribe();
      expect(original.id).toBe('');
    });
  });

  // ── lastPayload ───────────────────────────────────────────────
  describe('lastPayload', () => {
    it('should store the enriched payload', () => {
      const { create, lastPayload } = setup();
      create({ id: '', name: 'Tag' }).subscribe();
      expect(lastPayload()).not.toBeNull();
      expect(lastPayload()?.['name']).toBe('Tag');
    });

    it('should update on each create call', () => {
      const { create, lastPayload } = setup();
      create({ id: 'a', name: 'First' }).subscribe();
      expect(lastPayload()?.['name']).toBe('First');

      create({ id: 'b', name: 'Second' }).subscribe();
      expect(lastPayload()?.['name']).toBe('Second');
    });

    it('should be set before the mutation executes', () => {
      const { create, lastPayload } = setup();
      apolloMutateSpy.mockImplementation(() => {
        expect(lastPayload()).not.toBeNull();
        return of({ data: null });
      });
      create({ id: '1', name: 'Tag' }).subscribe();
    });

    it('should be readonly', () => {
      const { lastPayload } = setup();
      expect((lastPayload as any).set).toBeUndefined();
    });
  });

  // ── Loading state ─────────────────────────────────────────────
  describe('loading state', () => {
    it('should be false after mutation completes', () => {
      const { create, loading } = setup();
      create({ id: '1', name: 'Tag' }).subscribe();
      expect(loading()).toBe(false);
    });

    it('should be readonly', () => {
      const { loading } = setup();
      expect((loading as any).set).toBeUndefined();
    });
  });

  // ── Apollo mutation call ──────────────────────────────────────
  describe('Apollo mutation', () => {
    it('should call apollo.mutate with the mutation and payload', () => {
      const { create } = setup();
      create({ id: '1', name: 'Tag' }).subscribe();

      expect(apolloMutateSpy).toHaveBeenCalledWith({
        mutation: MOCK_MUTATION,
        variables: { payload: { id: '1', name: 'Tag' } },
        context: { headers: undefined },
      });
    });

    it('should pass custom headers to the mutation context', () => {
      const { create } = setup();
      const headers = { 'X-Tenant-Id': 'abc' };
      create({ id: '1', name: 'Tag' }, headers).subscribe();

      expect(apolloMutateSpy).toHaveBeenCalledWith({
        mutation: MOCK_MUTATION,
        variables: { payload: { id: '1', name: 'Tag' } },
        context: { headers },
      });
    });

    it('should send the enriched payload (with UUID) to Apollo', () => {
      const { create } = setup();
      create({ id: '', name: 'Tag' }).subscribe();

      const calledPayload = apolloMutateSpy.mock.calls[0][0].variables.payload;
      expect(calledPayload.id).toBeDefined();
      expect(calledPayload.id).not.toBe('');
      expect(calledPayload.name).toBe('Tag');
    });

    it('should return the Apollo mutation result', () => {
      const { create } = setup();
      let result: any;
      create({ id: '1', name: 'Tag' }).subscribe((r) => (result = r));
      expect(result).toEqual({ data: { createTag: { id: '1', name: 'Tag' } } });
    });
  });
});
