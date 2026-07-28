"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Uuid = void 0;
const uuid_validate_1 = __importDefault(require("uuid-validate"));
const functions_1 = require("../functions");
/**
 * Utility class for UUID generation and validation.
 */
class Uuid {
    /**
     * Validates whether a string is a valid UUID.
     *
     * @param uuid - The string to validate.
     * @returns `true` if the string is a valid UUID, `false` otherwise.
     */
    static validate(uuid) {
        return (0, uuid_validate_1.default)(uuid);
    }
    /**
     * Generates a UUID.
     *
     * - Without `seed`: generates a random UUID v4.
     * - With `seed`: generates a deterministic UUID v5 based on the seed,
     *   meaning the same seed always produces the same UUID.
     *
     * @param seed - Optional seed string for deterministic UUID v5 generation.
     * @returns The generated UUID string.
     */
    static generate(seed) {
        return (0, functions_1.uuid)(seed);
    }
}
exports.Uuid = Uuid;
//# sourceMappingURL=uuid.js.map