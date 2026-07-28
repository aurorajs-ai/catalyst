import { ValueObject } from './value-object';
export declare abstract class StringValueObject extends ValueObject<string | null | undefined> {
    set value(value: string | null | undefined);
    get value(): string | null | undefined;
    validateStringRules(value: string | null | undefined): void;
    toString(): string;
}
//# sourceMappingURL=string.value-object.d.ts.map