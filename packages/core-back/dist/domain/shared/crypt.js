"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Crypt = void 0;
const bcrypt_1 = require("bcrypt");
const node_crypto_1 = require("node:crypto");
const node_fs_1 = require("node:fs");
class Crypt {
    // Confidentiality: encrypt with public key (hybrid AES-GCM + RSA-OAEP)
    static encrypt(plaintext, recipientPublicPem) {
        // 1) AES session key and nonce
        const aesKey = (0, node_crypto_1.randomBytes)(32); // AES-256
        const iv = (0, node_crypto_1.randomBytes)(12); // Recommended 96-bit nonce for GCM
        // 2) encrypt data with AES-GCM
        const cipher = (0, node_crypto_1.createCipheriv)('aes-256-gcm', aesKey, iv);
        const cipherText = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
        const authTag = cipher.getAuthTag();
        // 3) wrap the AES key with RSA-OAEP (SHA-256)
        const wrappedKey = (0, node_crypto_1.publicEncrypt)({
            key: recipientPublicPem,
            padding: node_crypto_1.constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256',
        }, aesKey);
        // We concatenate everything into a single base64url string (cleaner than normal base64).
        const parts = [
            wrappedKey.toString('base64'),
            iv.toString('base64'),
            authTag.toString('base64'),
            cipherText.toString('base64'),
        ];
        return parts.join(':'); // 🔸 format: wrappedKey:iv:authTag:cipherText
    }
    static encryptWithAuroraPublicKey(plaintext) {
        const publicKey = (0, node_fs_1.readFileSync)(process.env.OAUTH_PUBLIC_KEY_PATH, 'utf8');
        return Crypt.encrypt(plaintext, publicKey);
    }
    // Confidentiality: decrypt with private key
    static decrypt(payload, recipientPrivatePem) {
        const [wrappedKey, iv, authTag, cipherText] = payload.split(':');
        const aesKey = (0, node_crypto_1.privateDecrypt)({
            key: recipientPrivatePem,
            padding: node_crypto_1.constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256',
        }, Buffer.from(wrappedKey, 'base64'));
        const decipher = (0, node_crypto_1.createDecipheriv)('aes-256-gcm', aesKey, Buffer.from(iv, 'base64'));
        decipher.setAuthTag(Buffer.from(authTag, 'base64'));
        const plaintext = Buffer.concat([
            decipher.update(Buffer.from(cipherText, 'base64')),
            decipher.final(),
        ]);
        return plaintext.toString('utf8');
    }
    static decryptWithAuroraPrivateKey(payload) {
        if (typeof payload !== 'string')
            return null;
        const privateKey = (0, node_fs_1.readFileSync)(process.env.OAUTH_PRIVATE_KEY_PATH, 'utf8');
        return Crypt.decrypt(payload, privateKey);
    }
    // Authenticity: sign with private key (RSASSA-PSS SHA-256)
    static sign(message, senderPrivatePem) {
        const sign = (0, node_crypto_1.createSign)('sha256');
        sign.update(message);
        sign.end();
        const signature = sign.sign({
            key: senderPrivatePem,
            padding: node_crypto_1.constants.RSA_PKCS1_PSS_PADDING,
            saltLength: 32,
        });
        return signature.toString('base64');
    }
    // Verification: with public
    static verifySignature(message, signatureB64, senderPublicPem) {
        const verify = (0, node_crypto_1.createVerify)('sha256');
        verify.update(message);
        verify.end();
        return verify.verify({
            key: senderPublicPem,
            padding: node_crypto_1.constants.RSA_PKCS1_PSS_PADDING,
            saltLength: 32,
        }, Buffer.from(signatureB64, 'base64'));
    }
    static sha1(data) {
        const generator = (0, node_crypto_1.createHash)('sha1');
        generator.update(data);
        return generator.digest('hex');
    }
    static hash(password, saltRounds = 10) {
        return (0, bcrypt_1.hashSync)(password, saltRounds);
    }
    static signature(secret, payload) {
        return (0, node_crypto_1.createHmac)('sha256', secret).update(payload).digest('hex');
    }
}
exports.Crypt = Crypt;
//# sourceMappingURL=crypt.js.map