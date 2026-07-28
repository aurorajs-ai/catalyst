import { ValueObject } from './value-object';
export declare abstract class NumberValueObject extends ValueObject<number | null | undefined> {
    set value(value: number | null | undefined);
    get value(): number | null | undefined;
    toString(): string;
}
//# sourceMappingURL=number.value-object.d.ts.map