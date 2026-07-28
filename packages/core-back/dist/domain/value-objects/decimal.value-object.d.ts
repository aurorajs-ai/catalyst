import { NumberValueObject } from './number.value-object';
export declare abstract class DecimalValueObject extends NumberValueObject {
    set value(value: number | null | undefined);
    get value(): number | null | undefined;
    toString(): string;
    decimalCount(value: number): {
        integers: number;
        decimals: number;
    };
}
//# sourceMappingURL=decimal.value-object.d.ts.map