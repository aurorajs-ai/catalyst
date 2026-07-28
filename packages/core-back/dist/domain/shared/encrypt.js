"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Encrypt = void 0;
const crypto = __importStar(require("node:crypto"));
class Encrypt {
    /**
     * Encrypts the given data using SHA-1.
     * @param data The data to encrypt.
     * @returns The SHA-1 hash of the data.
     */
    static sha1(data) {
        const generator = crypto.createHash('sha1');
        generator.update(data);
        return generator.digest('hex');
    }
    /**
     * Encodes the given data to Base64 format.
     * @param data The data to encode.
     * @returns The Base64 encoded string.
     */
    static base64Encode(data) {
        return Buffer.from(data).toString('base64');
    }
    /**
     * Decodes the given Base64 encoded data.
     * @param data The Base64 encoded string to decode.
     * @returns The decoded string.
     */
    static base64Decode(data) {
        return Buffer.from(data, 'base64').toString('utf-8');
    }
}
exports.Encrypt = Encrypt;
//# sourceMappingURL=encrypt.js.map