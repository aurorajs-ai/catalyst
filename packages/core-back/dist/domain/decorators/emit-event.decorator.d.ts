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
export declare function EmitEvent(eventName: string, options?: EmitEventOptions): MethodDecorator;
//# sourceMappingURL=emit-event.decorator.d.ts.map