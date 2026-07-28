"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.setDrizzleIncrementFunction = void 0;
const drizzle_orm_1 = require("drizzle-orm");
/**
 * Drizzle successor of `setSequelizeIncrementFunction`: every numeric value in
 * the payload becomes a SQL increment expression over its column
 * (`"column" + value`), so `updateAndIncrement` adds to the current value
 * instead of overwriting it. Non-numeric values pass through untouched.
 */
const setDrizzleIncrementFunction = (table, payload) => {
    const columns = table;
    for (const [key, value] of Object.entries(payload)) {
        if (typeof value === 'number' && columns[key] !== undefined) {
            payload[key] = (0, drizzle_orm_1.sql) `${columns[key]} + ${value}`;
        }
    }
    return payload;
};
exports.setDrizzleIncrementFunction = setDrizzleIncrementFunction;
//# sourceMappingURL=set-drizzle-increment.function.js.map