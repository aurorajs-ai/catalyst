import { KeyValue } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

/**
 * Converts a TypeScript string enum into a sorted `KeyValue<string, string>[]`
 * array, using a custom priority order.
 *
 * Enum keys present in the `order` array are sorted by their position;
 * keys **not** included are appended at the end in their original declaration order.
 *
 * This pipe is **pure** — Angular only re-evaluates it when the input
 * reference changes.
 *
 * @example
 * ```html
 * <!-- basic usage with custom order -->
 * <mat-select formControlName="type">
 *   @for (type of MyEnum | enumOrder: myOrder; track type.key) {
 *     <mat-option [value]="type.key">{{ type.value }}</mat-option>
 *   }
 * </mat-select>
 * ```
 *
 * ```typescript
 * // in the component
 * myOrder: string[] = [
 *   MyEnum.FIRST,
 *   MyEnum.SECOND,
 *   MyEnum.THIRD,
 * ];
 * ```
 *
 * @example
 * ```html
 * <!-- without order array — keeps original enum declaration order -->
 * @for (type of MyEnum | enumOrder; track type.key) { ... }
 * ```
 */
@Pipe({
  name: 'enumOrder',
  pure: true,
})
export class EnumOrderPipe implements PipeTransform {
  transform(
    enumObj: Record<string, string>,
    order: string[] = [],
  ): KeyValue<string, string>[] {
    const entries: KeyValue<string, string>[] = Object.keys(enumObj).map(
      (key) => ({
        key,
        value: enumObj[key],
      }),
    );

    return entries.sort((a, b) => {
      const indexA = order.indexOf(a.key);
      const indexB = order.indexOf(b.key);

      return (
        (indexA === -1 ? order.length : indexA) -
        (indexB === -1 ? order.length : indexB)
      );
    });
  }
}
