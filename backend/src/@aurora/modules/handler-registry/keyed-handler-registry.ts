import { Injectable, OnModuleInit } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { HANDLER_KEYS } from './handler.decorator.js';

/**
 * Generic handler registry that discovers `@Handler`-decorated providers
 * during bootstrap (onModuleInit) and indexes them by key.
 *
 * The registry is domain-agnostic: it stores raw instances and returns them
 * to the caller, which is responsible for knowing the handler's interface and
 * orchestrating its methods. This design keeps the registry free of any BC
 * or @app import (HR-PORTS-001 COMPLY).
 *
 * Usage:
 *   const projectors = registry.resolveAll('sap.BusinessPartner.Created.v1');
 *   for (const p of projectors) await p.project(raw, event);
 */
@Injectable()
export class KeyedHandlerRegistry<T = unknown> implements OnModuleInit {
  private readonly byKey = new Map<string, T[]>();

  constructor(private readonly discovery: DiscoveryService) {}

  onModuleInit(): void {
    for (const wrapper of this.discovery.getProviders()) {
      if (!wrapper.metatype) continue;

      const keys: string[] | undefined = Reflect.getMetadata(HANDLER_KEYS, wrapper.metatype);
      if (!keys || keys.length === 0) continue;

      for (const key of keys) {
        const existing = this.byKey.get(key) ?? [];
        existing.push(wrapper.instance as T);
        this.byKey.set(key, existing);
      }
    }
  }

  /**
   * Returns all handler instances registered under the given key.
   * Returns an empty array (never throws) when the key is unknown.
   */
  resolveAll(key: string): T[] {
    return this.byKey.get(key) ?? [];
  }
}
