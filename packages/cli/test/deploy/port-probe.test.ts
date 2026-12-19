import { expect } from 'chai';
import { createServer, type Server } from 'node:net';

import {
  buildTunnelCommand,
  probePorts,
  tcpProbe,
  type TcpProbe,
} from '../../src/deploy/domain/port-probe.ts';

/** A probe whose answers are fixed per port; `true` means the port accepted a connection. */
function fakeProbe(open: number[]): TcpProbe {
  return async (_host, port) => open.includes(port);
}

describe('port probe', () => {
  describe('probePorts', () => {
    it('has no violation when 22 is open and 8000, 6001 and 6002 are closed', async () => {
      expect(await probePorts('203.0.113.10', 22, fakeProbe([22, 80, 443]))).to.deep.equal([]);
    });

    it('names a dashboard port that accepts a connection', async () => {
      const violations = await probePorts('203.0.113.10', 22, fakeProbe([22, 8000]));

      expect(violations).to.have.length(1);
      expect(violations[0]).to.include('8000');
      expect(violations[0]).to.include('open');
    });

    it('expects the declared SSH port open, not 22', async () => {
      expect(await probePorts('203.0.113.10', 2222, fakeProbe([2222]))).to.deep.equal([]);

      const violations = await probePorts('203.0.113.10', 2222, fakeProbe([22]));
      expect(violations).to.have.length(1);
      expect(violations[0]).to.include('2222');
      expect(violations[0]).to.include('not reachable');
    });

    it('names SSH when 22 does not accept a connection', async () => {
      const violations = await probePorts('203.0.113.10', 22, fakeProbe([]));

      expect(violations).to.have.length(1);
      expect(violations[0]).to.include('22');
      expect(violations[0]).to.include('not reachable');
    });

    it('names every violation', async () => {
      const violations = await probePorts('203.0.113.10', 22, fakeProbe([8000, 6001, 6002]));

      expect(violations).to.have.length(4);
      for (const port of ['22', '8000', '6001', '6002']) {
        expect(violations.join('\n')).to.include(port);
      }
    });
  });

  describe('tcpProbe', () => {
    let server: Server;
    let openPort: number;

    beforeEach(async () => {
      server = createServer();
      await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', resolve);
      });
      openPort = (server.address() as { port: number }).port;
    });

    afterEach(async () => {
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });
    });

    it('is true for a listening port', async () => {
      expect(await tcpProbe('127.0.0.1', openPort, 2000)).to.equal(true);
    });

    it('is false for a closed port', async () => {
      const closedPort = openPort;
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
      });

      expect(await tcpProbe('127.0.0.1', closedPort, 2000)).to.equal(false);
      server = createServer();
      await new Promise<void>((resolve) => {
        server.listen(0, '127.0.0.1', resolve);
      });
    });

    it('is false when the connection times out', async () => {
      // 192.0.2.0/24 is reserved for documentation and never routed.
      expect(await tcpProbe('192.0.2.1', 22, 100)).to.equal(false);
    });
  });

  describe('buildTunnelCommand', () => {
    it('forwards the three Coolify ports through user@host with the key and the port', () => {
      expect(
        buildTunnelCommand({
          host: '203.0.113.10',
          port: 2222,
          privateKeyPath: '/home/dev/.ssh/project.pem',
          user: 'root',
        }),
      ).to.equal(
        'ssh -N -i /home/dev/.ssh/project.pem -p 2222 -L 8000:localhost:8000 -L 6001:localhost:6001 -L 6002:localhost:6002 root@203.0.113.10',
      );
    });

    it('quotes a key path with spaces', () => {
      const command = buildTunnelCommand({
        host: 'h',
        port: 22,
        privateKeyPath: '/home/my user/key.pem',
        user: 'root',
      });

      expect(command).to.include("-i '/home/my user/key.pem'");
    });
  });
});
