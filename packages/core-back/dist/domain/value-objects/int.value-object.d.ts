import { NumberValueObject } from './number.value-object';
export declare abstract class IntValueObject extends NumberValueObject {
    set value(value: number | null | undefined);
    get value(): number | null | undefined;
    toString(): string;
}
//# sourceMappingURL=int.value-object.d.ts.map