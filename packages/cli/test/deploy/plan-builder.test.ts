import { expect } from 'chai';

import type { AuroraConfig } from '../../src/deploy/domain/config.js';

import {
  buildPlans,
  deriveNodeEnv,
  resolveEnvironments,
} from '../../src/deploy/domain/plan-builder.js';

function makeSingleEnvConfig(): AuroraConfig {
  const environments = new Map();
  environments.set('prod', {
    back: {
      database: {
        name: 'test_db',
        type: 'postgresql' as const,
        user: 'test_user',
      },
      dnsRecordType: 'A' as const,
      dnsZone: 'test.com',
      domain: 'api.test.com',
    },
    front: {
      dnsRecordType: 'A' as const,
      dnsZone: 'test.com',
      domain: 'app.test.com',
      envConfiguration: 'production',
    },
    server: { host: '1.2.3.4', plan: 'Default' },
  });
  return {
    environments,
    project: { email: 'test@test.com', name: 'test-project', repo: 'org/repo' },
    server: { host: '1.2.3.4', plan: 'Default' },
  };
}

function makeMultiEnvConfig(): AuroraConfig {
  const environments = new Map();
  environments.set('dev', {
    back: {
      database: {
        name: 'dev_db',
        type: 'postgresql' as const,
        user: 'dev_user',
      },
      dnsRecordType: 'A' as const,
      dnsZone: 'test.com',
      domain: 'dev-api.test.com',
    },
    front: {
      dnsRecordType: 'A' as const,
      dnsZone: 'test.com',
      domain: 'dev-app.test.com',
      envConfiguration: 'development',
    },
    server: { host: '1.2.3.4', plan: 'Default' },
  });
  environments.set('prod', {
    back: {
      database: {
        name: 'prod_db',
        type: 'postgresql' as const,
        user: 'prod_user',
      },
      dir: 'api',
      dnsRecordType: 'A' as const,
      dnsZone: 'test.com',
      domain: 'api.test.com',
    },
    server: { host: '10.0.0.1', plan: 'Premium' },
  });
  return {
    environments,
    project: { email: 'test@test.com', name: 'test-project', repo: 'org/repo' },
    server: { host: '1.2.3.4', plan: 'Default' },
  };
}

const baseFlags = {
  dbPassword: 'secret',
  ftpPassword: 'ftp123',
  pleskSshUser: 'root',
  skipCicd: false,
  skipDns: false,
  skipHosting: false,
  skipSsh: false,
};

describe('plan-builder', () => {
  describe('resolveEnvironments', () => {
    it('returns all environments', () => {
      const result = resolveEnvironments(makeMultiEnvConfig());
      expect(result).to.deep.equal(['dev', 'prod']);
    });

    it('returns single environment', () => {
      const result = resolveEnvironments(makeSingleEnvConfig());
      expect(result).to.deep.equal(['prod']);
    });

    it('filters by --env flag', () => {
      const result = resolveEnvironments(makeMultiEnvConfig(), 'dev');
      expect(result).to.deep.equal(['dev']);
    });

    it('throws for unknown environment', () => {
      expect(() =>
        resolveEnvironments(makeMultiEnvConfig(), 'staging'),
      ).to.throw('Environment "staging" not found');
    });
  });

  describe('buildPlans', () => {
    it('builds plans for single-env config (both targets)', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags);

      expect(plans).to.have.length(2);
      expect(plans[0].target).to.equal('back');
      expect(plans[0].secretPrefix).to.equal('PROD_BACK_');
      expect(plans[0].environment).to.equal('prod');
      expect(plans[1].target).to.equal('front');
      expect(plans[1].secretPrefix).to.equal('PROD_FRONT_');
    });

    it('builds plans for multi-env config', () => {
      const config = makeMultiEnvConfig();
      const plans = buildPlans(config, ['dev', 'prod'], baseFlags);

      expect(plans).to.have.length(3);
      expect(plans[0].domain).to.equal('dev-api.test.com');
      expect(plans[0].secretPrefix).to.equal('DEV_BACK_');
      expect(plans[0].environment).to.equal('dev');
      expect(plans[1].domain).to.equal('dev-app.test.com');
      expect(plans[1].secretPrefix).to.equal('DEV_FRONT_');
      expect(plans[2].domain).to.equal('api.test.com');
      expect(plans[2].secretPrefix).to.equal('PROD_BACK_');
      expect(plans[2].server.host).to.equal('10.0.0.1');
    });

    it('filters by target flag', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags, 'back');

      expect(plans).to.have.length(1);
      expect(plans[0].target).to.equal('back');
    });

    it('throws when db-password is missing but target has database', () => {
      const config = makeSingleEnvConfig();
      const flags = { ...baseFlags, dbPassword: undefined };

      expect(() => buildPlans(config, ['prod'], flags, 'back')).to.throw(
        'DB password required for environment "prod"',
      );
    });

    it('does not require db-password when target has no database', () => {
      const config = makeSingleEnvConfig();
      const flags = { ...baseFlags, dbPassword: undefined };
      const plans = buildPlans(config, ['prod'], flags, 'front');

      expect(plans).to.have.length(1);
      expect(plans[0].database).to.be.undefined;
    });

    it('uses per-env ftp password over global', () => {
      const config = makeMultiEnvConfig();
      const flags = {
        ...baseFlags,
        envFtpPasswords: { dev: 'dev-ftp', prod: 'prod-ftp' },
        ftpPassword: 'global-ftp',
      };
      const plans = buildPlans(config, ['dev', 'prod'], flags);

      expect(plans[0].ftpPassword).to.equal('dev-ftp');
      expect(plans[2].ftpPassword).to.equal('prod-ftp');
    });

    it('falls back to global ftp password when per-env is missing', () => {
      const config = makeMultiEnvConfig();
      const flags = {
        ...baseFlags,
        envFtpPasswords: { dev: 'dev-ftp' },
        ftpPassword: 'global-ftp',
      };
      const plans = buildPlans(config, ['dev', 'prod'], flags);

      expect(plans[0].ftpPassword).to.equal('dev-ftp');
      expect(plans[2].ftpPassword).to.equal('global-ftp');
    });

    it('throws when no ftp password available for environment', () => {
      const config = makeSingleEnvConfig();
      const flags = { ...baseFlags, ftpPassword: undefined };

      expect(() => buildPlans(config, ['prod'], flags)).to.throw(
        'FTP password required for environment "prod"',
      );
    });

    it('does not require ftp password when hosting is skipped', () => {
      const config = makeSingleEnvConfig();
      const flags = { ...baseFlags, ftpPassword: undefined, skipHosting: true };
      const plans = buildPlans(config, ['prod'], flags, 'front');

      expect(plans).to.have.length(1);
    });

    it('uses per-env db password over global', () => {
      const config = makeMultiEnvConfig();
      const flags = {
        ...baseFlags,
        dbPassword: 'global-db',
        envDbPasswords: { dev: 'dev-db', prod: 'prod-db' },
      };
      const plans = buildPlans(config, ['dev', 'prod'], flags, 'back');

      expect(plans[0].database!.password).to.equal('dev-db');
      expect(plans[1].database!.password).to.equal('prod-db');
    });

    it('falls back to global db password when per-env is missing', () => {
      const config = makeMultiEnvConfig();
      const flags = {
        ...baseFlags,
        dbPassword: 'global-db',
        envDbPasswords: { dev: 'dev-db' },
      };
      const plans = buildPlans(config, ['dev', 'prod'], flags, 'back');

      expect(plans[0].database!.password).to.equal('dev-db');
      expect(plans[1].database!.password).to.equal('global-db');
    });

    it('throws when no db password available for environment with database', () => {
      const config = makeSingleEnvConfig();
      const flags = { ...baseFlags, dbPassword: undefined };

      expect(() => buildPlans(config, ['prod'], flags, 'back')).to.throw(
        'DB password required for environment "prod"',
      );
    });

    it('sets default dir to backend/frontend', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags);

      expect(plans[0].dir).to.equal('backend');
      expect(plans[1].dir).to.equal('frontend');
    });

    it('uses custom dir from config', () => {
      const config = makeMultiEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags, 'back');

      expect(plans[0].dir).to.equal('api');
    });

    it('sets dotEnvEnc default for back', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags, 'back');

      expect(plans[0].dotEnvEnc).to.equal('.env.prod.enc');
    });

    it('sets dotEnvEnc with env name for multi-env back', () => {
      const config = makeMultiEnvConfig();
      const plans = buildPlans(config, ['dev'], baseFlags, 'back');

      expect(plans[0].dotEnvEnc).to.equal('.env.dev.enc');
    });

    it('does not set dotEnvEnc for front targets', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags, 'front');

      expect(plans[0].dotEnvEnc).to.be.undefined;
    });

    it('passes envConfiguration only for front targets', () => {
      const config = makeSingleEnvConfig();
      const plans = buildPlans(config, ['prod'], baseFlags);

      expect(plans[0].envConfiguration).to.be.undefined; // back
      expect(plans[1].envConfiguration).to.equal('production'); // front (explicit)
    });

    it('defaults envConfiguration to env name when not specified', () => {
      const config = makeMultiEnvConfig();
      config.environments.get('prod')!.front = {
        dnsRecordType: 'A' as const,
        dnsZone: 'test.com',
        domain: 'app.test.com',
      };
      const plans = buildPlans(config, ['dev', 'prod'], baseFlags);
      const devFront = plans.find(
        (p) => p.environment === 'dev' && p.target === 'front',
      );
      const prodFront = plans.find(
        (p) => p.environment === 'prod' && p.target === 'front',
      );

      expect(devFront!.envConfiguration).to.equal('development'); // explicit
      expect(prodFront!.envConfiguration).to.equal('prod'); // defaulted to env name
    });
  });

  describe('deriveNodeEnv', () => {
    it('maps dev to development', () => {
      expect(deriveNodeEnv('dev')).to.equal('development');
    });

    it('maps prod to production', () => {
      expect(deriveNodeEnv('prod')).to.equal('production');
    });

    it('maps qa to qa', () => {
      expect(deriveNodeEnv('qa')).to.equal('qa');
    });

    it('uses env name as-is for unknown environments', () => {
      expect(deriveNodeEnv('staging')).to.equal('staging');
    });
  });
});
