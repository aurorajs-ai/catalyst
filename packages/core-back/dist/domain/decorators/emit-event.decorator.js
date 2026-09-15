"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmitEvent = EmitEvent;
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
function EmitEvent(eventName, options) {
    return function (_target, _propertyKey, descriptor) {
        const originalMethod = descriptor.value;
        descriptor.value = async function (...args) {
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
//# sourceMappingURL=emit-event.decorator.js.map