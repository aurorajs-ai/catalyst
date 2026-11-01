/** The comparison, exception and report logic of the parity harness, on hand-made entries. */

import { expect } from 'chai';

import {
  classifyDifferences,
  compareEntries,
  formatReport,
  type ParityEntry,
} from './parity-report.js';

const entry = (file: string, category: string, value: string): ParityEntry => ({
  category,
  entry: value,
  file,
});

describe('parity harness — comparison and report', () => {
  it('compareEntries finds nothing when both sides register the same entries in any order', () => {
    const imperative = [entry('a.ts', 'imports', 'X'), entry('a.ts', 'imports', 'Y')];
    const generated = [entry('a.ts', 'imports', 'Y'), entry('a.ts', 'imports', 'X')];

    expect(compareEntries(imperative, generated)).to.deep.equal([]);
  });

  it('compareEntries names the side that has an entry the other lacks', () => {
    const differences = compareEntries(
      [entry('a.ts', 'imports', 'X'), entry('a.ts', 'imports', 'ToolsModule')],
      [entry('a.ts', 'imports', 'X'), entry('a.ts', 'imports', '...projectModules')],
    );

    expect(differences).to.deep.equal([
      { category: 'imports', entry: '...projectModules', file: 'a.ts', presentIn: 'generated' },
      { category: 'imports', entry: 'ToolsModule', file: 'a.ts', presentIn: 'imperative' },
    ]);
  });

  it('classifyDifferences accepts a named exception and keeps its reason', () => {
    const differences = compareEntries([], [entry('a.ts', 'imports', '...projectModules')]);
    const report = classifyDifferences(differences, [
      {
        category: 'imports',
        entry: '...projectModules',
        file: 'a.ts',
        presentIn: 'generated',
        reason: 'developer counterpart',
      },
    ]);

    expect(report.unexpected).to.deep.equal([]);
    expect(report.excepted.map((item) => item.reason)).to.deep.equal(['developer counterpart']);
    expect(report.stale).to.deep.equal([]);
    expect(report.isParity).to.equal(true);
  });

  it('classifyDifferences does not let an exception cover another side, entry or file', () => {
    const differences = compareEntries([entry('a.ts', 'imports', 'X')], []);
    const report = classifyDifferences(differences, [
      { entry: 'X', file: 'a.ts', presentIn: 'generated', reason: 'wrong side' },
      { entry: 'Y', file: 'a.ts', reason: 'wrong entry' },
      { entry: 'X', file: 'b.ts', reason: 'wrong file' },
    ]);

    expect(report.unexpected).to.have.length(1);
    expect(report.stale.map((item) => item.reason)).to.have.members([
      'wrong side',
      'wrong entry',
      'wrong file',
    ]);
    expect(report.isParity).to.equal(false);
  });

  it('an exception without category or entry covers every difference of its file; a RegExp covers a family', () => {
    const differences = compareEntries(
      [entry('auth.ts', 'imports', 'A'), entry('auth.ts', 'providers', 'B'), entry('b.ts', 'x', 'Icon1')],
      [],
    );
    const report = classifyDifferences(differences, [
      { file: 'auth.ts', reason: 'covered by 5.x' },
      { entry: /^Icon/, file: 'b.ts', reason: 'icons' },
    ]);

    expect(report.unexpected).to.deep.equal([]);
    expect(report.excepted).to.have.length(3);
  });

  it('formatReport lists the differences per file and category, and the stale exceptions', () => {
    const report = classifyDifferences(
      compareEntries([entry('a.ts', 'imports', 'ToolsModule')], []),
      [{ entry: 'Gone', file: 'z.ts', reason: 'no longer needed' }],
    );
    const text = formatReport(report);

    expect(text).to.include('a.ts');
    expect(text).to.include('[imports]');
    expect(text).to.include('only imperative: ToolsModule');
    expect(text).to.include('stale exception');
    expect(text).to.include('no longer needed');
  });
});
