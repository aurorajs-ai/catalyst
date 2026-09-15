export interface EmitEventOptions {
  /**
   * When true, emits the argument at `payloadIndex` position
   * instead of the return value. Useful for bulk operations where the
   * return value is not the entity data (e.g., returns `true`).
   */
  returnInputPayload?: boolean;

  /**
   * Index of the method argument to use as payload when `returnInputPayload`
   * is true. Defaults to `0` (first argument).
   */
  payloadIndex?: number;
}

/**
 * Decorator that emits a domain event via EventEmitter2 after the method
 * completes successfully. Designed to be stacked above @ApplySchema/@Format
 * so the emitted payload contains the already-formatted data.
 *
 * The handler class must expose an `eventEmitter: EventEmitter2` property
 * (injected via constructor).
 *
 * @example
 * ```ts
 * @EmitEvent('iam.tag.created')
 * @ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })
 * async main(payload, meta?) { ... }
 * ```
 */
export function EmitEvent(eventName: string, options?: EmitEventOptions): MethodDecorator {
  return function (_target, _propertyKey, descriptor: PropertyDescriptor) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (this: any, ...args: unknown[]) {
      const result = await originalMethod.apply(this, args);

      if (this.eventEmitter) {
        this.eventEmitter.emit(eventName, {
          payload: options?.returnInputPayload ? args[options?.payloadIndex ?? 0] : result,
          meta: { timestamp: new Date().toISOString() },
        });
      }

      return result;
    };

    return descriptor;
  };
}
