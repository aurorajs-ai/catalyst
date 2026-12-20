import { expect } from 'chai';

import type { Property } from '../../../src/generator/domain/model.ts';

import { getColumnSizingForProperty } from '../../../src/generator/domain/column-width.ts';

function prop(overrides: Partial<Property>): Property {
  return {
    name: 'field',
    type: 'varchar',
    ...overrides,
  } as Property;
}

describe('getColumnSizingForProperty', () => {
  describe('rigid types', () => {
    it('boolean → size 100, no minSize', () => {
      expect(getColumnSizingForProperty(prop({ type: 'boolean' }))).to.deep.equal({
        size: 100,
      });
    });

    it('date → size 140, no minSize', () => {
      expect(getColumnSizingForProperty(prop({ type: 'date' }))).to.deep.equal({
        size: 140,
      });
    });

    it('dateTime → size 165, no minSize (wider than date: DateCell appends HH:mm)', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'dateTime' })),
      ).to.deep.equal({ size: 165 });
    });

    it('timestamp → size 100, no minSize (re-modeled to numeric group)', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'timestamp' })),
      ).to.deep.equal({ size: 100 });
    });

    it('enum → size 120, no minSize', () => {
      expect(getColumnSizingForProperty(prop({ type: 'enum' }))).to.deep.equal({
        size: 120,
      });
    });

    it('int → size 100, no minSize', () => {
      expect(getColumnSizingForProperty(prop({ type: 'int' }))).to.deep.equal({
        size: 100,
      });
    });

    it('bigint, smallint, decimal, float share numeric sizing (100)', () => {
      for (const type of ['bigint', 'smallint', 'decimal', 'float'] as const) {
        expect(getColumnSizingForProperty(prop({ type }))).to.deep.equal({
          size: 100,
        });
      }
    });

    it('id → size 280, no minSize (defensive — usually filtered)', () => {
      expect(getColumnSizingForProperty(prop({ type: 'id' }))).to.deep.equal({
        size: 280,
      });
    });
  });

  describe('elastic types', () => {
    it('varchar without length → short-form 200/120', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'varchar' })),
      ).to.deep.equal({ minSize: 120, size: 200 });
    });

    it('varchar with length ≤ 100 → short-form 200/120', () => {
      expect(
        getColumnSizingForProperty(prop({ length: 80, type: 'varchar' })),
      ).to.deep.equal({ minSize: 120, size: 200 });
    });

    it('varchar with length > 100 → long-form 300/160', () => {
      expect(
        getColumnSizingForProperty(prop({ length: 500, type: 'varchar' })),
      ).to.deep.equal({ minSize: 160, size: 300 });
    });

    it('varchar with maxLength taking precedence over length', () => {
      expect(
        getColumnSizingForProperty(
          prop({ length: 50, maxLength: 500, type: 'varchar' }),
        ),
      ).to.deep.equal({ minSize: 160, size: 300 });
    });

    it('varchar with maxLength absent falls back to length', () => {
      expect(
        getColumnSizingForProperty(prop({ length: 200, type: 'varchar' })),
      ).to.deep.equal({ minSize: 160, size: 300 });
    });

    it('char follows the same length rules as varchar', () => {
      expect(getColumnSizingForProperty(prop({ type: 'char' }))).to.deep.equal({
        minSize: 120,
        size: 200,
      });
      expect(
        getColumnSizingForProperty(prop({ maxLength: 200, type: 'char' })),
      ).to.deep.equal({ minSize: 160, size: 300 });
    });

    it('text → unconditionally long-form 300/160', () => {
      expect(getColumnSizingForProperty(prop({ type: 'text' }))).to.deep.equal({
        minSize: 160,
        size: 300,
      });
    });

    it('password → short-form 200/120', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'password' })),
      ).to.deep.equal({ minSize: 120, size: 200 });
    });
  });

  describe('FK label override', () => {
    it('isFkLabel: true → 220/140 regardless of underlying type', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'id' }), { isFkLabel: true }),
      ).to.deep.equal({ minSize: 140, size: 220 });
    });

    it('isFkLabel: true beats varchar long-form', () => {
      expect(
        getColumnSizingForProperty(prop({ length: 500, type: 'varchar' }), {
          isFkLabel: true,
        }),
      ).to.deep.equal({ minSize: 140, size: 220 });
    });

    it('isFkLabel: false behaves like default (no override)', () => {
      expect(
        getColumnSizingForProperty(prop({ type: 'boolean' }), {
          isFkLabel: false,
        }),
      ).to.deep.equal({ size: 100 });
    });
  });

  describe('default branch', () => {
    it('json → elastic short-form 200/120', () => {
      expect(getColumnSizingForProperty(prop({ type: 'json' }))).to.deep.equal({
        minSize: 120,
        size: 200,
      });
    });

    it('jsonb → elastic short-form 200/120', () => {
      expect(getColumnSizingForProperty(prop({ type: 'jsonb' }))).to.deep.equal({
        minSize: 120,
        size: 200,
      });
    });

    it('array → elastic short-form 200/120', () => {
      expect(getColumnSizingForProperty(prop({ type: 'array' }))).to.deep.equal({
        minSize: 120,
        size: 200,
      });
    });
  });
});
