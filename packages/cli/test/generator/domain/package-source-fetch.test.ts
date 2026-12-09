import { expect } from 'chai';

import { buildCloneArgs } from '../../../src/generator/domain/package-source-fetch.js';

describe('buildCloneArgs', () => {
  it('passes the URL after "--" so it can never be read as a git option', () => {
    const args = buildCloneArgs('--upload-pack=touch /tmp/x', '3.2.0', '/tmp/clone');

    expect(args.indexOf('--')).to.be.greaterThan(-1);
    expect(args.indexOf('--upload-pack=touch /tmp/x')).to.be.greaterThan(args.indexOf('--'));
    // Nothing before the separator may look like the URL: the option parser stops at "--".
    expect(args.slice(0, args.indexOf('--')).some((arg) => arg.includes('upload-pack'))).to.equal(false);
  });

  it('clones one commit at the tag equal to the version, into the given directory', () => {
    const args = buildCloneArgs('https://example.com/org/portal.repo', '3.2.0', '/tmp/clone');

    expect(args).to.deep.equal([
      'clone',
      '--depth',
      '1',
      '--branch',
      '3.2.0',
      '--',
      'https://example.com/org/portal.repo',
      '/tmp/clone',
    ]);
  });
});
