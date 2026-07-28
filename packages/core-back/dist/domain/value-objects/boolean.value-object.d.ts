import { ValueObject } from './value-object';
export declare abstract class BooleanValueObject extends ValueObject<boolean | null | undefined> {
    set value(value: boolean | null | undefined);
    get value(): boolean | null | undefined;
    toString(): string;
}
//# sourceMappingURL=boolean.value-object.d.ts.map