import { expect } from 'chai';

import { getDialogWidthClass } from '../../../src/generator/domain/dialog-width.js';

describe('getDialogWidthClass', () => {
  it('sm → w-[min(92vw,28rem)]', () => {
    expect(getDialogWidthClass('sm')).to.equal('w-[min(92vw,28rem)]');
  });

  it('md → w-[min(92vw,42rem)]', () => {
    expect(getDialogWidthClass('md')).to.equal('w-[min(92vw,42rem)]');
  });

  it('lg → w-[min(92vw,56rem)]', () => {
    expect(getDialogWidthClass('lg')).to.equal('w-[min(92vw,56rem)]');
  });

  it('xl → w-[min(92vw,72rem)]', () => {
    expect(getDialogWidthClass('xl')).to.equal('w-[min(92vw,72rem)]');
  });

  it('full → w-[min(95vw,90rem)] (ultrawide-capped, not a bare w-[95vw])', () => {
    expect(getDialogWidthClass('full')).to.equal('w-[min(95vw,90rem)]');
  });

  it('undefined (unset) defaults to the md class', () => {
    expect(getDialogWidthClass()).to.equal('w-[min(92vw,42rem)]');
  });
});
