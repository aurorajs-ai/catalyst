/* eslint-disable camelcase -- Coolify API field names are snake_case */
import type { CoolifyEnvironmentTarget } from './deployment-resolver.js';

export type ApplicationRole = 'backend' | 'frontend';

export interface ResourceIds {
  projectUuid: string;
  serverUuid: string;
}

export interface EnvVarBody {
  is_buildtime: boolean;
  is_literal: boolean;
  is_multiline: boolean;
  is_runtime: boolean;
  key: string;
  value: string;
}

export interface UploadVolume {
  mountPath: string;
  name: string;
}

/** Template constants: the images' ports and their health checks. */
const APPLICATIONS = {
  backend: { healthPath: '/api/health', port: '3000' },
  frontend: { healthPath: '/', port: '80' },
} as const;

export const POSTGRES_PORT = '5432';
export const REDIS_PORT = '6379';

// The versions local development runs. Without an image Coolify picks its own
// default; only a create sends it, so an existing database keeps its image.
const POSTGRES_IMAGE = 'postgres:18-alpine';
const REDIS_IMAGE = 'redis:8-alpine';

/** Persistent volumes of the backend (`StorageService` writes under both). */
export const UPLOAD_VOLUMES: UploadVolume[] = [
  { mountPath: '/app/backend/public', name: 'uploads-public' },
  { mountPath: '/app/backend/private', name: 'uploads-private' },
];

export function applicationName(environment: string, role: ApplicationRole): string {
  return `${environment}-${role}`;
}

export function databaseResourceNames(environment: string): { postgres: string; redis: string } {
  return { postgres: `${environment}-postgres`, redis: `${environment}-redis` };
}

export function projectBody(target: CoolifyEnvironmentTarget): { name: string } {
  return { name: target.project.name };
}

export function environmentBody(target: CoolifyEnvironmentTarget): { name: string } {
  return { name: target.name };
}

export function postgresBody(
  target: CoolifyEnvironmentTarget,
  ids: ResourceIds,
  password: string,
): Record<string, unknown> {
  const { database } = target.back;
  if (!database) {
    throw new Error(`Environment ${target.name} declares no back.database.`);
  }

  return {
    environment_name: target.name,
    image: POSTGRES_IMAGE,
    instant_deploy: true,
    name: databaseResourceNames(target.name).postgres,
    postgres_db: database.name,
    postgres_password: password,
    postgres_user: database.user,
    project_uuid: ids.projectUuid,
    server_uuid: ids.serverUuid,
  };
}

export function redisBody(
  target: CoolifyEnvironmentTarget,
  ids: ResourceIds,
  password: string,
): Record<string, unknown> {
  return {
    environment_name: target.name,
    image: REDIS_IMAGE,
    instant_deploy: true,
    name: databaseResourceNames(target.name).redis,
    project_uuid: ids.projectUuid,
    redis_password: password,
    server_uuid: ids.serverUuid,
  };
}

/**
 * The create body of an application. A declared domain is set over https and
 * Coolify's own generation is switched off; without one Coolify generates the
 * domain. `ports_exposes` is only ever set here: a later PATCH is not applied
 * by the proxy.
 */
export function applicationBody(
  role: ApplicationRole,
  target: CoolifyEnvironmentTarget,
  ids: ResourceIds,
): Record<string, unknown> {
  const side = role === 'backend' ? target.back : target.front;
  const { healthPath, port } = APPLICATIONS[role];

  return {
    ...(side.domain ? { domains: `https://${side.domain}` } : {}),
    autogenerate_domain: !side.domain,
    docker_registry_image_name: side.image,
    docker_registry_image_tag: target.name,
    environment_name: target.name,
    health_check_enabled: true,
    health_check_path: healthPath,
    health_check_port: port,
    instant_deploy: false,
    name: applicationName(target.name, role),
    ports_exposes: port,
    project_uuid: ids.projectUuid,
    server_uuid: ids.serverUuid,
  };
}

export function storageBody(volume: UploadVolume): {
  mount_path: string;
  name: string;
  type: 'persistent';
} {
  return { mount_path: volume.mountPath, name: volume.name, type: 'persistent' };
}

export interface PostgresIdentity {
  database: string;
  password: string;
  user: string;
}

/**
 * The database resource is the single source of its name, user and password: they are read back,
 * never kept elsewhere. The resource is created once and never patched.
 */
export function readPostgres(resource: {
  postgres_db?: string;
  postgres_password?: string;
  postgres_user?: string;
}): PostgresIdentity {
  if (!resource.postgres_password || !resource.postgres_db || !resource.postgres_user) {
    throw new Error('The PostgreSQL resource returned no database, user or password.');
  }

  return { database: resource.postgres_db, password: resource.postgres_password, user: resource.postgres_user };
}

/** The Redis resource has no password field: it is only inside `internal_db_url`. */
export function readRedisPassword(resource: { internal_db_url?: string }): string {
  const match = /^redis:\/\/[^:@/]*:([^@]+)@/.exec(resource.internal_db_url ?? '');
  if (!match) {
    throw new Error('The Redis resource returned no password in its connection URL.');
  }

  return match[1];
}

export interface VariableSources {
  /** The decrypted file, already checked for CLI-owned keys. */
  decrypted: Record<string, string>;
  oauth: { privateKey: string; publicKey: string };
  postgres?: PostgresIdentity & { uuid: string };
  redis?: { password: string; uuid: string };
  target: CoolifyEnvironmentTarget;
}

/** The application's exact variable set. Resource values come from the resources, never from the application. */
export function desiredVariables(sources: VariableSources): Record<string, string> {
  const { decrypted, oauth, postgres, redis, target } = sources;
  const variables: Record<string, string> = {
    ...decrypted,
    OAUTH_PRIVATE_KEY: oauth.privateKey,
    OAUTH_PUBLIC_KEY: oauth.publicKey,
  };

  const { database } = target.back;
  if (database) {
    if (!postgres) {
      throw new Error(`Environment ${target.name} declares a database but no PostgreSQL resource was given.`);
    }

    Object.assign(variables, {
      DATABASE_HOST: postgres.uuid,
      DATABASE_PASSWORD: postgres.password,
      DATABASE_PORT: POSTGRES_PORT,
      DATABASE_SCHEMA: postgres.database,
      DATABASE_USER: postgres.user,
    });
  }

  if (target.back.redis) {
    if (!redis) {
      throw new Error(`Environment ${target.name} declares redis but no Redis resource was given.`);
    }

    Object.assign(variables, {
      REDIS_HOST: redis.uuid,
      REDIS_PASSWORD: redis.password,
      REDIS_PORT,
    });
  }

  return variables;
}

/** Literal (a `$` is not interpolated), runtime-only, and multiline when the value holds a newline. */
export function envVarBody(key: string, value: string): EnvVarBody {
  return {
    is_buildtime: false,
    is_literal: true,
    is_multiline: value.includes('\n'),
    is_runtime: true,
    key,
    value,
  };
}
