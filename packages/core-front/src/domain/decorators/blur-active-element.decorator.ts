/**
 * Method decorator that blurs the currently focused DOM element
 * before executing the decorated method.
 *
 * Prevents UI side effects (visible tooltips, pending validations,
 * virtual keyboard on mobile) when the user triggers an action
 * while an input still holds focus.
 *
 * @example
 * ```typescript
 * @BlurActiveElement()
 * onSave(): void {
 *     // The active input has already lost focus at this point
 *     this.doSomething();
 * }
 * ```
 */
export function BlurActiveElement(): MethodDecorator {
  return (
    target: any,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
  ) => {
    const originalMethod = descriptor.value;

    descriptor.value = function (...args: any[]) {
      const active = document.activeElement as HTMLElement | null;

      if (active && typeof active.blur === 'function') {
        active.blur();
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
