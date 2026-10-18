import { expect } from 'chai';

import type {
  ApplicationPort,
  ApplicationResult,
} from '../../src/deploy/ports/application.port.js';

import {
  buildCurlArgv,
  buildCurlConfig,
  escapeCurlConfig,
  parseCurlResponse,
} from '../../src/deploy/domain/curl-config.js';

/** The port compiles in the test run: a fake must satisfy it. */
const fakePort: ApplicationPort = {
  async ensureApplications(): Promise<ApplicationResult> {
    return {
      appliesAtNextDeployment: [],
      appliesOnlyByPush: [],
      changed: [],
      resources: { backendUuid: 'backend1' },
      urls: { backend: '', frontend: '' },
    };
  },
};

describe('curl config', () => {
  it('exposes the application port', async () => {
    const result = await fakePort.ensureApplications({} as never);

    expect(result.changed).to.deep.equal([]);
  });

  describe('escapeCurlConfig', () => {
    it('escapes backslashes and double quotes', () => {
      expect(escapeCurlConfig(String.raw`a\b"c`)).to.equal(String.raw`a\\b\"c`);
    });

    it(String.raw`turns a newline into the \n escape, so a PEM stays on one config line`, () => {
      expect(escapeCurlConfig('-----BEGIN-----\nAAAA\n-----END-----\n')).to.equal(
        String.raw`-----BEGIN-----\nAAAA\n-----END-----\n`,
      );
    });

    it('escapes carriage returns and tabs', () => {
      expect(escapeCurlConfig('a\r\tb')).to.equal(String.raw`a\r\tb`);
    });

    it('leaves a dollar sign and other characters alone', () => {
      const value = ['a$HOME b', '{PATH}', " c$$d 'q' &()"].join('$');

      expect(escapeCurlConfig(value)).to.equal(value);
    });

    it('escapes the backslash first, so an escape sequence is not doubled wrongly', () => {
      expect(escapeCurlConfig(String.raw`\n`)).to.equal(String.raw`\\n`);
    });
  });

  describe('buildCurlConfig', () => {
    it('holds the token, the method and no body for a GET', () => {
      const config = buildCurlConfig({ method: 'GET', token: '7|abc' });

      expect(config).to.equal(
        [
          'header = "Authorization: Bearer 7|abc"',
          'header = "Accept: application/json"',
          'request = "GET"',
          '',
        ].join('\n'),
      );
    });

    it('adds the content type and the JSON body for a write', () => {
      const config = buildCurlConfig({
        body: { data: [{ key: 'K', value: 'a"b\nc$d' }] },
        method: 'PATCH',
        token: '7|abc',
      });

      expect(config).to.include('header = "Content-Type: application/json"');
      expect(config).to.include('request = "PATCH"');
      const dataLine = config.split('\n').find((line) => line.startsWith('data = '))!;
      // One physical line, and the JSON survives curl's unescaping.
      expect(dataLine).to.not.include('\n');
      const unescaped = dataLine
        .slice('data = "'.length, -1)
        .replaceAll(String.raw`\"`, '"')
        .replaceAll(String.raw`\\`, '\\');
      expect(JSON.parse(unescaped)).to.deep.equal({ data: [{ key: 'K', value: 'a"b\nc$d' }] });
    });

    it('carries a multiline PEM value as one data line', () => {
      const pem = '-----BEGIN RSA PRIVATE KEY-----\nMIIE\n-----END RSA PRIVATE KEY-----\n';
      const config = buildCurlConfig({
        body: { value: pem },
        method: 'POST',
        token: '7|abc',
      });

      expect(config.split('\n').filter((line) => line.startsWith('data = '))).to.have.length(1);
      expect(config).to.not.include('BEGIN RSA PRIVATE KEY-----\nMIIE');
    });

    it('rejects a token that could add a config line', () => {
      expect(() => buildCurlConfig({ method: 'GET', token: 'a"\nurl = "http://evil' })).to.throw(
        'token',
      );
    });

    it('rejects a method that is not one of the four used', () => {
      expect(() => buildCurlConfig({ method: 'TRACE' as never, token: '7|abc' })).to.throw('method');
    });
  });

  describe('buildCurlArgv', () => {
    it('is constants plus the validated URL, with the config read from stdin', () => {
      expect(buildCurlArgv('applications/abc123/envs?is_preview=false')).to.deep.equal([
        'curl',
        '--silent',
        '--show-error',
        '--max-time',
        '60',
        '--config',
        '-',
        '--write-out',
        '\n%{http_code}',
        'http://localhost:8000/api/v1/applications/abc123/envs?is_preview=false',
      ]);
    });

    it('allows the query of a deploy call', () => {
      expect(buildCurlArgv('deploy?uuid=abc&force=true').at(-1)).to.equal(
        'http://localhost:8000/api/v1/deploy?uuid=abc&force=true',
      );
    });

    for (const bad of ['a b', 'a;id', 'a|b', 'a`id`', 'a$(id)', "a'b", 'a"b', 'a\nb', '../x', '/abs', 'a>b']) {
      it(`rejects the path ${JSON.stringify(bad)}`, () => {
        expect(() => buildCurlArgv(bad)).to.throw('path');
      });
    }
  });

  describe('parseCurlResponse', () => {
    it('reads the status code from the last line and the body before it', () => {
      expect(parseCurlResponse('{"uuid":"x"}\n201')).to.deep.equal({
        body: '{"uuid":"x"}',
        status: 201,
      });
    });

    it('keeps a multiline body intact', () => {
      expect(parseCurlResponse('line1\nline2\n200')).to.deep.equal({
        body: 'line1\nline2',
        status: 200,
      });
    });

    it('tolerates a trailing newline after the status', () => {
      expect(parseCurlResponse('{}\n200\n').status).to.equal(200);
    });

    it('fails when there is no status code, without echoing the output', () => {
      expect(() => parseCurlResponse('secret-body-without-status')).to.throw(
        'status',
      );
      try {
        parseCurlResponse('secret-body-without-status');
      } catch (error) {
        expect((error as Error).message).to.not.include('secret-body');
      }
    });
  });
});
