import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

import {
  acceptOrigin,
  ignoreOrigin,
  rejectOrigin,
} from '../../../src/origin/domain/actions.js';

describe('origin actions', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpdir(), 'origin-actions-'));
  });

  afterEach(() => {
    fs.rmSync(root, { force: true, recursive: true });
  });

  function writePair(name: string, currentBody: string, originBody: string) {
    const current = path.join(root, `${name}.ts`);
    const origin = path.join(root, `${name}.origin.ts`);
    fs.writeFileSync(current, currentBody, 'utf8');
    fs.writeFileSync(origin, originBody, 'utf8');
    return { current, origin };
  }

  describe('acceptOrigin', () => {
    it('adopts the proposal by renaming origin over current', () => {
      const { current, origin } = writePair('foo', 'old', 'new');

      const result = acceptOrigin(current);

      expect(result.status).to.equal('applied');
      expect(fs.existsSync(origin)).to.equal(false);
      expect(fs.readFileSync(current, 'utf8')).to.equal('new');
    });

    it('returns noop when origin is missing', () => {
      const current = path.join(root, 'lonely.ts');
      fs.writeFileSync(current, 'x', 'utf8');

      const result = acceptOrigin(current);

      expect(result.status).to.equal('noop');
      expect(result.reason).to.equal('no origin file');
      expect(fs.readFileSync(current, 'utf8')).to.equal('x');
    });

    it('is idempotent on repeat invocation', () => {
      const { current } = writePair('foo', 'old', 'new');
      acceptOrigin(current);
      const second = acceptOrigin(current);
      expect(second.status).to.equal('noop');
    });
  });

  describe('rejectOrigin', () => {
    it('deletes the origin and leaves current untouched', () => {
      const { current, origin } = writePair('foo', 'mine', 'proposed');

      const result = rejectOrigin(current);

      expect(result.status).to.equal('applied');
      expect(fs.existsSync(origin)).to.equal(false);
      expect(fs.readFileSync(current, 'utf8')).to.equal('mine');
    });

    it('returns noop when origin is missing', () => {
      const current = path.join(root, 'lonely.ts');
      fs.writeFileSync(current, 'x', 'utf8');
      expect(rejectOrigin(current).status).to.equal('noop');
    });
  });

  describe('ignoreOrigin', () => {
    it('prepends // ignored file for .ts and deletes origin', () => {
      const { current, origin } = writePair('foo', 'body', 'proposal');

      const result = ignoreOrigin(current);

      expect(result.status).to.equal('applied');
      expect(fs.existsSync(origin)).to.equal(false);
      expect(fs.readFileSync(current, 'utf8')).to.equal(
        '// ignored file\nbody',
      );
    });

    it('prepends <!-- ignored file --> for .html', () => {
      const current = path.join(root, 'page.html');
      const origin = path.join(root, 'page.origin.html');
      fs.writeFileSync(current, '<div>x</div>', 'utf8');
      fs.writeFileSync(origin, '<div>y</div>', 'utf8');

      ignoreOrigin(current);

      expect(fs.readFileSync(current, 'utf8')).to.equal(
        '<!-- ignored file -->\n<div>x</div>',
      );
    });

    it('prepends # ignored file for .graphql', () => {
      const current = path.join(root, 'schema.graphql');
      const origin = path.join(root, 'schema.origin.graphql');
      fs.writeFileSync(current, 'type Query', 'utf8');
      fs.writeFileSync(origin, 'type X', 'utf8');

      ignoreOrigin(current);

      expect(fs.readFileSync(current, 'utf8')).to.equal(
        '# ignored file\ntype Query',
      );
    });

    it('does not double the marker on second invocation', () => {
      const { current, origin } = writePair('foo', 'body', 'proposal');
      ignoreOrigin(current);

      // recreate origin and run again
      fs.writeFileSync(origin, 'proposal2', 'utf8');
      ignoreOrigin(current);

      expect(fs.readFileSync(current, 'utf8')).to.equal(
        '// ignored file\nbody',
      );
    });

    it('returns noop when origin is missing', () => {
      const current = path.join(root, 'lonely.ts');
      fs.writeFileSync(current, 'x', 'utf8');
      expect(ignoreOrigin(current).status).to.equal('noop');
    });
  });
});
