import vm from 'node:vm';

import { Obj, obj } from './obj.js';

describe('Obj', () => {
  describe('factory function', () => {
    it('should create an Obj instance', () => {
      const instance = obj({ key: 'value' });
      expect(instance).toBeInstanceOf(Obj);
    });

    it('should wrap the provided object', () => {
      const data = { key: 'value' };
      expect(obj(data).toObject()).toEqual(data);
    });
  });

  describe('toObject', () => {
    it('should return the underlying object', () => {
      const data = { a: 1, b: 'two' };
      expect(new Obj(data).toObject()).toEqual(data);
    });
  });

  describe('deepMapValues', () => {
    it('should map leaf values of a flat object', () => {
      const result = obj({ a: 1, b: 2 })
        .deepMapValues((val) => (val as number) * 10)
        .toObject();
      expect(result).toEqual({ a: 10, b: 20 });
    });

    it('should recursively map nested object values', () => {
      const result = obj({ a: { b: { c: 5 } } })
        .deepMapValues((val) => (val as number) + 1)
        .toObject();
      expect(result).toEqual({ a: { b: { c: 6 } } });
    });

    it('should map values inside arrays', () => {
      const result = obj({ items: [1, 2, 3] })
        .deepMapValues((val) => (val as number) * 2)
        .toObject();
      expect(result).toEqual({ items: [2, 4, 6] });
    });

    it('should handle mixed nested structures', () => {
      const result = obj({
        a: 'hello',
        b: { c: [1, 2], d: 'world' },
      })
        .deepMapValues((val) => (typeof val === 'string' ? val.toUpperCase() : val))
        .toObject();
      expect(result).toEqual({
        a: 'HELLO',
        b: { c: [1, 2], d: 'WORLD' },
      });
    });

    it('should pass the key to the callback', () => {
      const keys: (string | number)[] = [];
      obj({ x: 1, y: 2 }).deepMapValues((_val, key) => {
        keys.push(key);
        return _val;
      });
      expect(keys).toEqual(['x', 'y']);
    });

    it('should return the same Obj instance for chaining', () => {
      const instance = obj({ a: 1 });
      const result = instance.deepMapValues((val) => val);
      expect(result).toBe(instance);
    });

    it('should treat a Date as a leaf instead of recursing into it', () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const result = obj({ createdAt, name: 'x' })
        .deepMapValues((val) => val)
        .toObject();
      expect(result.createdAt).toBe(createdAt);
    });

    it('should pass a Date to the callback so it can be transformed', () => {
      const result = obj({ createdAt: new Date('2026-01-01T00:00:00.000Z') })
        .deepMapValues((val) => (val instanceof Date ? val.toISOString() : val))
        .toObject();
      expect(result.createdAt).toBe('2026-01-01T00:00:00.000Z');
    });

    it('should treat a Date inside an array as a leaf', () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const result = obj({ dates: [createdAt] })
        .deepMapValues((val) => val)
        .toObject();
      expect(result.dates[0]).toBe(createdAt);
    });

    it('should preserve null values (null is treated as object, not as leaf)', () => {
      const result = obj({ a: null, b: 1 })
        .deepMapValues((val) => (val as number) * 2)
        .toObject();
      expect(result).toEqual({ a: null, b: 2 });
    });
  });

  describe('deepMapKeys', () => {
    it('should transform keys of a flat object', () => {
      const result = Obj.deepMapKeys({ firstName: 'John', lastName: 'Doe' }, (key) =>
        String(key).toUpperCase(),
      );
      expect(result).toEqual({ FIRSTNAME: 'John', LASTNAME: 'Doe' });
    });

    it('should recursively transform nested object keys', () => {
      const result = Obj.deepMapKeys({ user: { firstName: 'John', age: 30 } }, (key) =>
        String(key).toUpperCase(),
      );
      expect(result).toEqual({ USER: { FIRSTNAME: 'John', AGE: 30 } });
    });

    it('should process arrays of objects', () => {
      const result = Obj.deepMapKeys([{ myKey: 1 }, { myKey: 2 }], (key) =>
        String(key).toUpperCase(),
      );
      expect(result).toEqual([{ MYKEY: 1 }, { MYKEY: 2 }]);
    });

    it('should handle nested arrays with objects', () => {
      const result = Obj.deepMapKeys(
        { items: [{ nestedKey: 'value' }] },
        (key) => `_${String(key)}`,
      );
      expect(result).toEqual({ _items: [{ _nestedKey: 'value' }] });
    });

    it('should return primitives as-is', () => {
      const fn = (k: string | symbol) => String(k).toUpperCase();
      expect(Obj.deepMapKeys('hello', fn)).toBe('hello');
      expect(Obj.deepMapKeys(42, fn)).toBe(42);
      expect(Obj.deepMapKeys(true, fn)).toBe(true);
    });

    it('should return null as-is', () => {
      expect(Obj.deepMapKeys(null, (k) => String(k))).toBeNull();
    });

    it('should return undefined as-is', () => {
      expect(Obj.deepMapKeys(undefined, (k) => String(k))).toBeUndefined();
    });

    it('should handle deeply nested structures', () => {
      const result = Obj.deepMapKeys(
        { a: { b: { c: { d: 'deep' } } } },
        (key) => `${String(key)}!`,
      );
      expect(result).toEqual({ 'a!': { 'b!': { 'c!': { 'd!': 'deep' } } } });
    });

    it('should preserve primitive leaf values', () => {
      const result = Obj.deepMapKeys({ str: 'text', num: 42, bool: true, nil: null }, (key) =>
        String(key).toUpperCase(),
      );
      expect(result).toEqual({
        STR: 'text',
        NUM: 42,
        BOOL: true,
        NIL: null,
      });
    });

    it('should accept a custom getKeys strategy', () => {
      const obj = { a: 1, b: 2, c: 3 };
      // Custom strategy that only returns key 'a'
      const getKeys = () => ['a'] as (string | symbol)[];
      const result = Obj.deepMapKeys(obj, (key) => String(key).toUpperCase(), getKeys);
      expect(result).toEqual({ A: 1 });
    });

    it('should handle empty objects', () => {
      expect(Obj.deepMapKeys({}, (k) => String(k))).toEqual({});
    });

    it('should handle empty arrays', () => {
      expect(Obj.deepMapKeys([], (k) => String(k))).toEqual([]);
    });
  });

  describe('removeUndefined', () => {
    it('should remove undefined values from a flat object', () => {
      const result = Obj.removeUndefined({ a: 1, b: undefined, c: 'three' });
      expect(result).toEqual({ a: 1, c: 'three' });
    });

    it('should recursively remove undefined values from nested objects', () => {
      const result = Obj.removeUndefined({
        a: 1,
        b: { c: undefined, d: 2 },
      });
      expect(result).toEqual({ a: 1, b: { d: 2 } });
    });

    it('should preserve arrays', () => {
      const result = Obj.removeUndefined({ a: [1, 2, 3], b: undefined });
      expect(result).toEqual({ a: [1, 2, 3] });
    });

    it('should preserve Date instances', () => {
      const date = new Date('2024-01-01');
      const result = Obj.removeUndefined({ date, b: undefined });
      expect(result).toEqual({ date });
      expect(result.date).toBeInstanceOf(Date);
    });

    it('should preserve null values', () => {
      const result = Obj.removeUndefined({ a: null, b: undefined });
      expect(result).toEqual({ a: null });
    });

    it('should return an empty object when all values are undefined', () => {
      const result = Obj.removeUndefined({ a: undefined, b: undefined });
      expect(result).toEqual({});
    });

    it('should return the same structure when no values are undefined', () => {
      const input = { a: 1, b: 'two', c: true };
      const result = Obj.removeUndefined(input);
      expect(result).toEqual(input);
    });

    it('should handle deeply nested undefined values', () => {
      const result = Obj.removeUndefined({
        a: { b: { c: { d: undefined, e: 'keep' } } },
      });
      expect(result).toEqual({ a: { b: { c: { e: 'keep' } } } });
    });
  });

  describe('getNestedObjectsFromParentId', () => {
    type Node = { id: string; parentId: string; name: string };

    const tree: Node[] = [
      { id: '1', parentId: '0', name: 'root-a' },
      { id: '2', parentId: '0', name: 'root-b' },
      { id: '3', parentId: '1', name: 'child-a1' },
      { id: '4', parentId: '1', name: 'child-a2' },
      { id: '5', parentId: '3', name: 'grandchild-a1-1' },
      { id: '6', parentId: '2', name: 'child-b1' },
    ];

    it('should return direct children of the given parentId', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, '0');
      const names = result.map((n) => n.name);
      expect(names).toContain('root-a');
      expect(names).toContain('root-b');
    });

    it('should return descendants in depth-first order', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, '0');
      const names = result.map((n) => n.name);
      expect(names).toEqual([
        'root-a',
        'child-a1',
        'grandchild-a1-1',
        'child-a2',
        'root-b',
        'child-b1',
      ]);
    });

    it('should return only the subtree of a specific parent', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, '1');
      const ids = result.map((n) => n.id);
      expect(ids).toEqual(['3', '5', '4']);
    });

    it('should return grandchildren recursively', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, '3');
      expect(result).toEqual([{ id: '5', parentId: '3', name: 'grandchild-a1-1' }]);
    });

    it('should return an empty array when parentId has no children', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, '5');
      expect(result).toEqual([]);
    });

    it('should return an empty array when parentId does not exist', () => {
      const result = Obj.getNestedObjectsFromParentId(tree, 'nonexistent');
      expect(result).toEqual([]);
    });

    it('should return an empty array when data is empty', () => {
      const result = Obj.getNestedObjectsFromParentId([], '0');
      expect(result).toEqual([]);
    });

    it('should handle a single-level flat list', () => {
      const flat: Node[] = [
        { id: 'a', parentId: 'root', name: 'first' },
        { id: 'b', parentId: 'root', name: 'second' },
      ];
      const result = Obj.getNestedObjectsFromParentId(flat, 'root');
      expect(result).toEqual(flat);
    });
  });

  describe('diff', () => {
    it('should return changed properties', () => {
      const orig = { a: 1, b: 2, c: 3 };
      const updated = { a: 1, b: 5, c: 3 };
      expect(Obj.diff(updated, orig)).toEqual({ b: 5 });
    });

    it('should return an empty object when objects are equal', () => {
      const data = { a: 1, b: 2 };
      expect(Obj.diff(data, { ...data })).toEqual({});
    });

    it('should handle nested object differences', () => {
      const orig = { a: { b: 1, c: 2 }, d: 3 };
      const updated = { a: { b: 1, c: 99 }, d: 3 };
      expect(Obj.diff(updated, orig)).toEqual({ a: { c: 99 } });
    });

    it('should handle array differences preserving index positions', () => {
      const orig = { items: [1, 2, 3] };
      const updated = { items: [1, 99, 3] };
      const result = Obj.diff(updated, orig) as any;
      // sparse array: index 1 has the changed value
      expect(result.items[1]).toBe(99);
      expect(result.items[0]).toBeUndefined();
      expect(result.items[2]).toBeUndefined();
    });

    it('should detect new properties in the updated object', () => {
      const orig = { a: 1 };
      const updated = { a: 1, b: 2 };
      expect(Obj.diff(updated, orig)).toEqual({ b: 2 });
    });

    it('should detect type changes', () => {
      const orig = { a: '1' } as any;
      const updated = { a: 1 } as any;
      expect(Obj.diff(updated, orig)).toEqual({ a: 1 });
    });

    it('should handle deeply nested changes', () => {
      const orig = { a: { b: { c: { d: 1 } } } };
      const updated = { a: { b: { c: { d: 2 } } } };
      expect(Obj.diff(updated, orig)).toEqual({ a: { b: { c: { d: 2 } } } });
    });

    it('should return empty for identical nested structures', () => {
      const orig = { a: { b: [1, 2] }, c: 'hello' };
      expect(Obj.diff({ ...orig, a: { b: [1, 2] } }, orig)).toEqual({});
    });

    it('should detect a changed Date, which has no own keys to compare structurally', () => {
      const orig = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      const updated = { publishedAt: new Date('2030-01-01T00:00:00.000Z') };
      expect(Obj.diff(updated, orig)).toEqual({
        publishedAt: new Date('2030-01-01T00:00:00.000Z'),
      });
    });

    it('should omit two distinct Date instances holding the same instant', () => {
      const orig = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      const updated = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      expect(Obj.diff(updated, orig)).toEqual({});
    });

    it('should emit a Date compared against an ISO string, rather than risk swallowing a real change', () => {
      const orig = { publishedAt: '2026-01-01T00:00:00.000Z' } as any;
      const updated = { publishedAt: new Date('2026-01-01T00:00:00.000Z') } as any;
      expect(Obj.diff(updated, orig)).toEqual({
        publishedAt: new Date('2026-01-01T00:00:00.000Z'),
      });
    });

    it('should detect a changed Date built in another realm, where instanceof Date is false', () => {
      const orig = { publishedAt: vm.runInNewContext("new Date('2026-01-01T00:00:00.000Z')") };
      const updated = { publishedAt: vm.runInNewContext("new Date('2030-01-01T00:00:00.000Z')") };
      expect(updated.publishedAt instanceof Date).toBe(false);
      expect(Obj.diff(updated, orig).publishedAt).toBe(updated.publishedAt);
    });

    it('should omit a Date from another realm holding the same instant as a native one', () => {
      const orig = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      const updated = { publishedAt: vm.runInNewContext("new Date('2026-01-01T00:00:00.000Z')") };
      expect(Obj.diff(updated, orig)).toEqual({});
    });

    it('should emit two Invalid Dates as a change, since NaN never equals NaN', () => {
      const orig = { publishedAt: new Date('not-a-date') };
      const updated = { publishedAt: new Date('also-not-a-date') };
      expect(Obj.diff(updated, orig).publishedAt).toBe(updated.publishedAt);
    });

    it('should detect a changed Date nested inside an object', () => {
      const orig = { meta: { publishedAt: new Date('2026-01-01T00:00:00.000Z') } };
      const updated = { meta: { publishedAt: new Date('2030-01-01T00:00:00.000Z') } };
      expect(Obj.diff(updated, orig)).toEqual({
        meta: { publishedAt: new Date('2030-01-01T00:00:00.000Z') },
      });
    });
  });

  describe('diffAtomic', () => {
    it('emits an array that gained an element whole, never sparse', () => {
      const original = { entityTypes: ['IamTag'] };
      const payload = { entityTypes: ['IamTag', 'IamAccount'] };
      const result = Obj.diffAtomic(payload, original);
      expect(result).toEqual({ entityTypes: ['IamTag', 'IamAccount'] });
      expect(Object.prototype.hasOwnProperty.call(result.entityTypes, '0')).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(result.entityTypes, '1')).toBe(true);
    });

    it('emits an array that lost an element whole, never a positional fragment', () => {
      const original = { tags: ['a', 'b'] };
      const payload = { tags: ['b'] };
      expect(Obj.diffAtomic(payload, original)).toEqual({ tags: ['b'] });
    });

    it('emits a reordered array whole', () => {
      const original = { tags: ['a', 'b', 'c'] };
      const payload = { tags: ['c', 'a', 'b'] };
      expect(Obj.diffAtomic(payload, original)).toEqual({ tags: ['c', 'a', 'b'] });
    });

    it('omits an array that is deeply equal but not the same reference', () => {
      const original = { entityTypes: ['IamTag'] };
      const payload = { entityTypes: ['IamTag'] };
      expect(payload.entityTypes).not.toBe(original.entityTypes);
      expect(Obj.diffAtomic(payload, original)).toEqual({});
    });

    it('emits a changed nested object (jsonb map) whole, preserving unchanged keys', () => {
      const original = { labelI18n: { en: 'Old', es: 'Hola' } };
      const payload = { labelI18n: { en: 'New', es: 'Hola' } };
      expect(Obj.diffAtomic(payload, original)).toEqual({
        labelI18n: { en: 'New', es: 'Hola' },
      });
    });

    it('omits a nested map (jsonb) that is deeply equal but not the same reference — the labelI18n-unchanged case', () => {
      const original = { m: { a: 1 } };
      const payload = { m: { a: 1 } };
      expect(payload.m).not.toBe(original.m);
      expect(Obj.diffAtomic(payload, original)).toEqual({});
    });

    it('never emits a key absent from the payload, even when the original holds a different value', () => {
      const original = { name: 'x', secret: '$2b$10$hash' };
      const payload = { name: 'x' };
      const result = Obj.diffAtomic(payload, original);
      expect(result).toEqual({});
      expect(Object.prototype.hasOwnProperty.call(result, 'secret')).toBe(false);
    });

    it('preserves the masked-secret guard (BR-OAUTH-APPLICATION-001): omitting secret never overwrites the stored hash', () => {
      const original = { code: 'app-1', secret: '$2b$10$realHash' };
      // The update payload omits `secret` entirely — the masked value never reaches here.
      const payload = { code: 'app-1' };
      const result = Obj.diffAtomic(payload, original);
      expect(result).not.toHaveProperty('secret');
    });

    it('emits a changed scalar the same way Obj.diff does', () => {
      const original = { name: 'old', code: 'same' };
      const payload = { name: 'new', code: 'same' };
      expect(Obj.diffAtomic(payload, original)).toEqual({ name: 'new' });
    });

    it('omits an unchanged scalar', () => {
      const original = { name: 'same', code: 'same' };
      const payload = { name: 'same', code: 'same' };
      expect(Obj.diffAtomic(payload, original)).toEqual({});
    });

    it('compares Date values by instant and emits the payload Date instance whole', () => {
      const original = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      const payload = { publishedAt: new Date('2026-02-01T00:00:00.000Z') };
      const result = Obj.diffAtomic(payload, original);
      expect(result.publishedAt).toBe(payload.publishedAt);
    });

    it('omits a Date that represents the same instant', () => {
      const original = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      const payload = { publishedAt: new Date('2026-01-01T00:00:00.000Z') };
      expect(Obj.diffAtomic(payload, original)).toEqual({});
    });

    it('emits a top-level value whose only change is a Date nested inside it', () => {
      const original = { meta: { publishedAt: new Date('2026-01-01T00:00:00.000Z') } };
      const payload = { meta: { publishedAt: new Date('2030-01-01T00:00:00.000Z') } };
      const result = Obj.diffAtomic(payload, original);
      expect(result.meta).toBe(payload.meta);
    });

    it('emits null when the payload nulls out a previously-set field, no accidental deep-walk', () => {
      const original: { a: number | null } = { a: 1 };
      const payload: { a: number | null } = { a: null };
      expect(Obj.diffAtomic(payload, original)).toEqual({ a: null });
    });

    it('omits a field that is null on both sides', () => {
      const original = { a: null };
      const payload = { a: null };
      expect(Obj.diffAtomic(payload, original)).toEqual({});
    });

    it('pins the same behavior as Obj.diff for a key present with an explicit undefined value', () => {
      type WithOptionalSecret = { name: string; secret: string | undefined };
      const original: WithOptionalSecret = { name: 'x', secret: 'hash' };
      const payloadWithExplicitUndefined: WithOptionalSecret = { name: 'x', secret: undefined };
      const fromDiff = Obj.diff(payloadWithExplicitUndefined, original) as Record<string, unknown>;
      const fromDiffAtomic = Obj.diffAtomic(payloadWithExplicitUndefined, original) as Record<
        string,
        unknown
      >;
      expect(Object.prototype.hasOwnProperty.call(fromDiff, 'secret')).toBe(true);
      expect(fromDiff.secret).toBeUndefined();
      expect(Object.prototype.hasOwnProperty.call(fromDiffAtomic, 'secret')).toBe(true);
      expect(fromDiffAtomic.secret).toBeUndefined();
    });

    it('only ever emits a subset of the payload own keys, never a key foreign to it', () => {
      const original = { a: 1 };
      const payload = { a: 2 };
      const result = Obj.diffAtomic(payload, original);
      expect(Object.keys(result).every((key) => Object.keys(payload).includes(key))).toBe(true);
    });
  });
});
