/**
 * TDD guard — `WidgetType.COLOR_PICKER` must be present and equal `'color-picker'`.
 *
 * Spec: Generator recognizes the `color-picker` widget token.
 *
 * Scenarios covered:
 *   (a) WidgetType.COLOR_PICKER === 'color-picker'
 *   (b) COLOR_PICKER is re-exported from model.ts (backwards-compatible import path)
 *
 * Run: pnpm exec mocha --forbid-only "test/generator/domain/widget-type.test.ts"
 */

import { expect } from 'chai';

import { WidgetType as WidgetTypeFromModel } from '../../../src/generator/domain/model.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';

describe('WidgetType tokens', () => {
  describe('color-picker', () => {
    it('(a) WidgetType.COLOR_PICKER equals the string "color-picker"', () => {
      expect(WidgetType.COLOR_PICKER).to.equal('color-picker');
    });

    it('(b) COLOR_PICKER is re-exported via model.ts', () => {
      expect(WidgetTypeFromModel.COLOR_PICKER).to.equal('color-picker');
    });
  });

  describe('string-list', () => {
    it('DIALOG_STRING_LIST equals the string "dialog-string-list"', () => {
      expect(WidgetType.DIALOG_STRING_LIST).to.equal('dialog-string-list');
    });

    it('INLINE_STRING_LIST equals the string "inline-string-list"', () => {
      expect(WidgetType.INLINE_STRING_LIST).to.equal('inline-string-list');
    });

    it('both tokens are re-exported via model.ts', () => {
      expect(WidgetTypeFromModel.DIALOG_STRING_LIST).to.equal('dialog-string-list');
      expect(WidgetTypeFromModel.INLINE_STRING_LIST).to.equal('inline-string-list');
    });
  });
});
