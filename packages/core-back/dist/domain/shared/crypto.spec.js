"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const bcrypt_1 = require("bcrypt");
const node_crypto_1 = require("node:crypto");
const crypt_1 = require("./crypt");
describe('Crypt', () => {
    let recipientPublicKey;
    let recipientPrivateKey;
    let otherPublicKey;
    beforeAll(() => {
        const recipientKeys = (0, node_crypto_1.generateKeyPairSync)('rsa', {
            modulusLength: 2048,
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        });
        const otherKeys = (0, node_crypto_1.generateKeyPairSync)('rsa', {
            modulusLength: 2048,
            publicKeyEncoding: { type: 'spki', format: 'pem' },
            privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        });
        recipientPublicKey = recipientKeys.publicKey;
        recipientPrivateKey = recipientKeys.privateKey;
        otherPublicKey = otherKeys.publicKey;
    });
    describe('encrypt / decrypt', () => {
        test('performs hybrid encryption round-trip', () => {
            const plaintext = 'Sensitive payload';
            const payload = crypt_1.Crypt.encrypt(plaintext, recipientPublicKey);
            const payloadParts = payload.split(':');
            expect(payloadParts).toHaveLength(4);
            payloadParts.forEach((part) => expect(part).toMatch(/^[A-Za-z0-9+/=]+$/));
            const decrypted = crypt_1.Crypt.decrypt(payload, recipientPrivateKey);
            expect(decrypted).toBe(plaintext);
        });
        test('encrypts and decrypts an empty string', () => {
            const plaintext = '';
            const payload = crypt_1.Crypt.encrypt(plaintext, recipientPublicKey);
            const decrypted = crypt_1.Crypt.decrypt(payload, recipientPrivateKey);
            expect(decrypted).toBe(plaintext);
        });
        test('encrypts and decrypts unicode content', () => {
            const plaintext = '¡Hola mundo! 🌍 日本語テスト';
            const payload = crypt_1.Crypt.encrypt(plaintext, recipientPublicKey);
            const decrypted = crypt_1.Crypt.decrypt(payload, recipientPrivateKey);
            expect(decrypted).toBe(plaintext);
        });
        test('produces different ciphertexts for the same plaintext', () => {
            const plaintext = 'Same input';
            const payload1 = crypt_1.Crypt.encrypt(plaintext, recipientPublicKey);
            const payload2 = crypt_1.Crypt.encrypt(plaintext, recipientPublicKey);
            expect(payload1).not.toBe(payload2);
        });
        test('fails to decrypt when payload is tampered', () => {
            const payload = crypt_1.Crypt.encrypt('Integrity matters', recipientPublicKey);
            const payloadParts = payload.split(':');
            payloadParts[3] = Buffer.from('tampered', 'utf8').toString('base64');
            expect(() => crypt_1.Crypt.decrypt(payloadParts.join(':'), recipientPrivateKey)).toThrow();
        });
        test('fails to decrypt with wrong private key', () => {
            const otherKeys = (0, node_crypto_1.generateKeyPairSync)('rsa', {
                modulusLength: 2048,
                publicKeyEncoding: { type: 'spki', format: 'pem' },
                privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
            });
            const payload = crypt_1.Crypt.encrypt('Secret', recipientPublicKey);
            expect(() => crypt_1.Crypt.decrypt(payload, otherKeys.privateKey)).toThrow();
        });
    });
    describe('sign / verifySignature', () => {
        test('verifies a valid signature', () => {
            const message = 'Message integrity check';
            const signature = crypt_1.Crypt.sign(message, recipientPrivateKey);
            expect(signature).toMatch(/^[A-Za-z0-9+/=]+$/);
            expect(crypt_1.Crypt.verifySignature(message, signature, recipientPublicKey)).toBe(true);
        });
        test('rejects a signature if message changes', () => {
            const message = 'Authenticity is key';
            const signature = crypt_1.Crypt.sign(message, recipientPrivateKey);
            expect(crypt_1.Crypt.verifySignature('Altered message', signature, recipientPublicKey)).toBe(false);
        });
        test('rejects signatures produced by a different key pair', () => {
            const message = 'Check signer identity';
            const signature = crypt_1.Crypt.sign(message, recipientPrivateKey);
            expect(crypt_1.Crypt.verifySignature(message, signature, otherPublicKey)).toBe(false);
        });
    });
    describe('sha1', () => {
        test('returns a 40-character hex string', () => {
            const result = crypt_1.Crypt.sha1('hello');
            expect(result).toMatch(/^[a-f0-9]{40}$/);
        });
        test('produces known SHA-1 digest for "hello"', () => {
            expect(crypt_1.Crypt.sha1('hello')).toBe('aaf4c61ddcc5e8a2dabede0f3b482cd9aea9434d');
        });
        test('produces different hashes for different inputs', () => {
            expect(crypt_1.Crypt.sha1('abc')).not.toBe(crypt_1.Crypt.sha1('def'));
        });
        test('is deterministic for the same input', () => {
            expect(crypt_1.Crypt.sha1('test')).toBe(crypt_1.Crypt.sha1('test'));
        });
    });
    describe('hash (bcrypt)', () => {
        test('returns a bcrypt hash string', () => {
            const hashed = crypt_1.Crypt.hash('password123');
            expect(hashed).toMatch(/^\$2[aby]\$/);
        });
        test('generated hash verifies against original password', () => {
            const password = 'mySecretPassword';
            const hashed = crypt_1.Crypt.hash(password);
            expect((0, bcrypt_1.compareSync)(password, hashed)).toBe(true);
        });
        test('generated hash does not verify against wrong password', () => {
            const hashed = crypt_1.Crypt.hash('correctPassword');
            expect((0, bcrypt_1.compareSync)('wrongPassword', hashed)).toBe(false);
        });
        test('produces different hashes for the same password (random salt)', () => {
            const password = 'samePassword';
            const hash1 = crypt_1.Crypt.hash(password);
            const hash2 = crypt_1.Crypt.hash(password);
            expect(hash1).not.toBe(hash2);
        });
        test('respects custom salt rounds', () => {
            const hashed = crypt_1.Crypt.hash('password', 4);
            expect(hashed).toMatch(/^\$2[aby]\$04\$/);
        });
    });
    describe('signature (HMAC-SHA256)', () => {
        test('returns a hex-encoded HMAC', () => {
            const result = crypt_1.Crypt.signature('secret', 'payload');
            expect(result).toMatch(/^[a-f0-9]{64}$/);
        });
        test('is deterministic for the same secret and payload', () => {
            const sig1 = crypt_1.Crypt.signature('key', 'data');
            const sig2 = crypt_1.Crypt.signature('key', 'data');
            expect(sig1).toBe(sig2);
        });
        test('produces different signatures for different secrets', () => {
            const sig1 = crypt_1.Crypt.signature('key1', 'data');
            const sig2 = crypt_1.Crypt.signature('key2', 'data');
            expect(sig1).not.toBe(sig2);
        });
        test('produces different signatures for different payloads', () => {
            const sig1 = crypt_1.Crypt.signature('key', 'data1');
            const sig2 = crypt_1.Crypt.signature('key', 'data2');
            expect(sig1).not.toBe(sig2);
        });
    });
});
//# sourceMappingURL=crypto.spec.js.map