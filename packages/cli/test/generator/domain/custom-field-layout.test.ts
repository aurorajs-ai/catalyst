/**
 * Unit tests for the two generator domain helpers of `add-custom-field-layout`
 * (design.md D2 and D5):
 *
 *  - `hasCustomFieldGroupTabs` — the group-tab predicate. Group-tabs exist
 *    only in the standalone view-mode form (D2): `hasCustomFields &&
 *    detailMode !== 'dialog' && !embed`. Read by three templates (the form
 *    component TS, `form-body.eta`, `view-frame.eta`) through this ONE
 *    helper, re-exported via `property-filters.ts`, so the three cannot
 *    drift apart.
 *  - `getViewCardWidthClass` — the field-count width class the view-mode
 *    detail card uses (`view-frame.eta` today, the form template once it
 *    owns its own card per D5). Same three-tier rule `view-frame.eta`
 *    already applies inline: ≤5 visible fields → `max-w-lg`, ≤10 →
 *    `max-w-3xl`, more → no width class (empty string).
 */

import { expect } from 'chai';

import {
  getViewCardWidthClass,
  hasCustomFieldGroupTabs,
} from '../../../src/generator/domain/custom-field-layout.js';

describe('custom-field-layout', () => {
  describe('hasCustomFieldGroupTabs', () => {
    it('true for a view-mode standalone hasCustomFields form', () => {
      expect(
        hasCustomFieldGroupTabs({ front: { detailMode: 'view' }, hasCustomFields: true }),
      ).to.equal(true);
    });

    it('true when detailMode is unset (defaults to view)', () => {
      expect(hasCustomFieldGroupTabs({ hasCustomFields: true })).to.equal(true);
    });

    it('false in dialog mode', () => {
      expect(
        hasCustomFieldGroupTabs({ front: { detailMode: 'dialog' }, hasCustomFields: true }),
      ).to.equal(false);
    });

    it('false for the form-embed (embed: true), even in view mode', () => {
      expect(
        hasCustomFieldGroupTabs(
          { front: { detailMode: 'view' }, hasCustomFields: true },
          { embed: true },
        ),
      ).to.equal(false);
    });

    it('false without hasCustomFields', () => {
      expect(hasCustomFieldGroupTabs({ front: { detailMode: 'view' } })).to.equal(false);
    });

    it('false without hasCustomFields even in dialog/embed combinations', () => {
      expect(
        hasCustomFieldGroupTabs({ front: { detailMode: 'dialog' } }, { embed: true }),
      ).to.equal(false);
    });
  });

  describe('getViewCardWidthClass', () => {
    it('max-w-lg for 5 or fewer visible fields', () => {
      expect(getViewCardWidthClass(0)).to.equal('max-w-lg');
      expect(getViewCardWidthClass(5)).to.equal('max-w-lg');
    });

    it('max-w-3xl for 6 to 10 visible fields', () => {
      expect(getViewCardWidthClass(6)).to.equal('max-w-3xl');
      expect(getViewCardWidthClass(10)).to.equal('max-w-3xl');
    });

    it('no width class (empty string) beyond 10 visible fields', () => {
      expect(getViewCardWidthClass(11)).to.equal('');
      expect(getViewCardWidthClass(50)).to.equal('');
    });
  });
});
