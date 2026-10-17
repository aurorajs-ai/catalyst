import { expect } from 'chai';

import {
  checkPreflight,
  parsePreflight,
  parseRootUserState,
  PREFLIGHT_PROBE_SCRIPT,
} from '../../src/deploy/domain/preflight.js';

interface ProbeOutput {
  df?: string;
  id?: string;
  memTotalKb?: number;
  nproc?: number;
  osRelease?: string;
  sudo?: string;
}

const UBUNTU_24 = 'ID=ubuntu\nVERSION_ID="24.04"\nPRETTY_NAME="Ubuntu 24.04.1 LTS"';
const UBUNTU_26 = 'ID=ubuntu\nVERSION_ID="26.04"\nPRETTY_NAME="Ubuntu 26.04.1 LTS"';
const UBUNTU_25_10 = 'ID=ubuntu\nVERSION_ID="25.10"\nPRETTY_NAME="Ubuntu 25.10"';
const UBUNTU_22 = 'ID=ubuntu\nVERSION_ID="22.04"\nPRETTY_NAME="Ubuntu 22.04.5 LTS"';
const UBUNTU_20 = 'ID=ubuntu\nVERSION_ID="20.04"\nPRETTY_NAME="Ubuntu 20.04.6 LTS"';
const UBUNTU_23_10 = 'ID=ubuntu\nVERSION_ID="23.10"\nPRETTY_NAME="Ubuntu 23.10"';
const DEBIAN_12 = 'ID=debian\nVERSION_ID="12"\nPRETTY_NAME="Debian GNU/Linux 12 (bookworm)"';

const DF_ROOMY = [
  'Filesystem     1024-blocks     Used Available Capacity Mounted on',
  '/dev/sda1         30298176  4879136  25402656      17% /',
].join('\n');

const DF_TIGHT = [
  'Filesystem     1024-blocks     Used Available Capacity Mounted on',
  '/dev/sda1         30298176 27298176   3000000      91% /',
].join('\n');

const SUDO_OK = 'rc=0\n';
const SUDO_PASSWORD = 'rc=1\nsudo: a password is required\n';
const SUDO_MISSING = 'rc=127\nsh: 1: sudo: not found\n';

function probeOutput(overrides: ProbeOutput = {}): string {
  const {
    df = DF_ROOMY,
    id = '0',
    memTotalKb = 4_015_148,
    nproc = 2,
    osRelease = UBUNTU_24,
    sudo = SUDO_OK,
  } = overrides;

  return [
    '[os-release]',
    osRelease,
    '[nproc]',
    String(nproc),
    '[meminfo]',
    `MemTotal:        ${memTotalKb} kB`,
    '[df]',
    df,
    '[id]',
    id,
    '[sudo]',
    sudo,
  ].join('\n');
}

function problems(overrides: ProbeOutput, sudoPasswordSupplied = false): string[] {
  return checkPreflight(parsePreflight(probeOutput(overrides)), {
    sudoPasswordSupplied,
  });
}

describe('preflight', () => {
  describe('parsePreflight', () => {
    it('extracts the release, resources and privilege facts', () => {
      expect(parsePreflight(probeOutput({ id: '1000', sudo: SUDO_PASSWORD }))).to.deep.equal({
        cpuCount: 2,
        distribution: 'ubuntu',
        freeDiskGb: 25_402_656 / 1024 / 1024,
        memoryMb: 4_015_148 / 1024,
        release: '24.04',
        sudo: 'password-required',
        uid: 1000,
      });
    });

    it('classifies root as not needing sudo, passwordless sudo and a missing sudo', () => {
      expect(parsePreflight(probeOutput({ id: '0', sudo: SUDO_MISSING })).sudo).to.equal('not-needed');
      expect(parsePreflight(probeOutput({ id: '1000', sudo: SUDO_OK })).sudo).to.equal('passwordless');
      expect(parsePreflight(probeOutput({ id: '1000', sudo: SUDO_MISSING })).sudo).to.equal('unavailable');
    });

    it('treats a sudoers refusal as unavailable', () => {
      const refusal = 'rc=1\nsudo: ops is not in the sudoers file.\n';

      expect(parsePreflight(probeOutput({ id: '1000', sudo: refusal })).sudo).to.equal('unavailable');
    });
  });

  describe('checkPreflight', () => {
    it('accepts Ubuntu 22.04, 24.04 and 26.04', () => {
      expect(problems({ osRelease: UBUNTU_22 })).to.deep.equal([]);
      expect(problems({ osRelease: UBUNTU_24 })).to.deep.equal([]);
      expect(problems({ osRelease: UBUNTU_26 })).to.deep.equal([]);
    });

    it('rejects the interim release 25.10, naming it and listing the three supported releases', () => {
      const [message, ...rest] = problems({ osRelease: UBUNTU_25_10 });

      expect(rest).to.deep.equal([]);
      expect(message).to.include('25.10');
      expect(message).to.include('Ubuntu 22.04, 24.04, 26.04');
    });

    it('rejects 20.04 and 23.10, naming the detected and the supported releases', () => {
      for (const osRelease of [UBUNTU_20, UBUNTU_23_10]) {
        const [message, ...rest] = problems({ osRelease });

        expect(rest).to.deep.equal([]);
        expect(message).to.include('ubuntu');
        expect(message).to.match(/20\.04|23\.10/);
        expect(message).to.include('22.04');
        expect(message).to.include('24.04');
      }
    });

    it('rejects another distribution', () => {
      const [message] = problems({ osRelease: DEBIAN_12 });

      expect(message).to.include('debian 12');
      expect(message).to.include('Ubuntu 22.04, 24.04, 26.04');
    });

    it('rejects fewer than 2 CPU, less than 2 GB of RAM and less than 10 GB of free disk', () => {
      const all = problems({ df: DF_TIGHT, memTotalKb: 1_000_000, nproc: 1 });

      expect(all).to.have.length(3);
      expect(all.join('\n')).to.match(/CPU/);
      expect(all.join('\n')).to.match(/RAM/);
      expect(all.join('\n')).to.match(/disk/);
    });

    it('accepts the memory a 2 GB virtual machine reports after the kernel reserve', () => {
      expect(problems({ memTotalKb: 1_985_000 })).to.deep.equal([]);
    });

    it('asks for CATALYST_SUDO_PASSWORD when sudo needs a password and none was supplied', () => {
      const [message] = problems({ id: '1000', sudo: SUDO_PASSWORD });

      expect(message).to.include('CATALYST_SUDO_PASSWORD');
    });

    it('accepts a sudo that needs a password when one was supplied', () => {
      expect(problems({ id: '1000', sudo: SUDO_PASSWORD }, true)).to.deep.equal([]);
    });

    it('rejects a user that cannot become root', () => {
      const [message] = problems({ id: '1000', sudo: SUDO_MISSING });

      expect(message).to.match(/root|sudo/);
    });
  });

  describe('parseRootUserState', () => {
    it('reports the root user as present or absent from the psql count', () => {
      expect(parseRootUserState('coolify_db=present\nroot_user_count=1\n')).to.equal('present');
      expect(parseRootUserState('coolify_db=present\nroot_user_count=0\n')).to.equal('absent');
    });

    it('reports the root user as absent when the database container does not exist', () => {
      expect(parseRootUserState('coolify_db=absent\n')).to.equal('absent');
    });
  });

  describe('probe scripts', () => {
    it('reads the sudo state without prompting', () => {
      expect(PREFLIGHT_PROBE_SCRIPT).to.include('sudo -n true');
    });
  });
});
