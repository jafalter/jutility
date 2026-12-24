const crypto = require('crypto');

/*
 * Format of an encrypted file:
 *
 *   magic (8) | version (1) | salt (16) | nonce (12) | ciphertext | tag (16)
 *
 * The key is derived from the password and the salt with scrypt, the content is encrypted with AES-256-GCM.
 * Everything before the ciphertext is authenticated as well.
 * Changing any of the parameters requires a new version.
 */
const MAGIC = Buffer.from("JUTILITY", "ascii");
const VERSION = 1;
const SALT_LENGTH = 16;
const NONCE_LENGTH = 12;
const TAG_LENGTH = 16;
const HEADER_LENGTH = MAGIC.length + 1 + SALT_LENGTH + NONCE_LENGTH;
const SCRYPT = { N : 2 ** 17, r : 8, p : 1, maxmem : 256 * 1024 * 1024 };

/**
 * Encrypts and decrypts file contents with a password.
 * All files encrypted by one instance share a salt, as scrypt is slow on purpose, but each gets its own random nonce.
 */
class FileCrypto {

    constructor(password) {
        this.password = password.normalize("NFC");
        this.salt = crypto.randomBytes(SALT_LENGTH);
        this.keys = new Map();
    }

    static isEncrypted(data) {
        return data.length >= MAGIC.length && data.subarray(0, MAGIC.length).equals(MAGIC);
    }

    encrypt(plain) {
        const nonce = crypto.randomBytes(NONCE_LENGTH);
        const header = Buffer.concat([MAGIC, Buffer.from([VERSION]), this.salt, nonce]);
        const cipher = crypto.createCipheriv("aes-256-gcm", this._key(this.salt), nonce, { authTagLength : TAG_LENGTH });
        cipher.setAAD(header);
        return Buffer.concat([header, cipher.update(plain), cipher.final(), cipher.getAuthTag()]);
    }

    decrypt(data) {
        if( !FileCrypto.isEncrypted(data) ) {
            throw new Error("Not encrypted with this version, use decrypt-old for files which were encrypted with version 1");
        }
        if( data.length > MAGIC.length && data[MAGIC.length] !== VERSION ) {
            throw new Error("Encrypted with a newer version of jutility");
        }
        if( data.length < HEADER_LENGTH + TAG_LENGTH ) throw new Error("The encrypted file is incomplete");
        const header = data.subarray(0, HEADER_LENGTH);
        const salt = header.subarray(MAGIC.length + 1, MAGIC.length + 1 + SALT_LENGTH);
        const nonce = header.subarray(HEADER_LENGTH - NONCE_LENGTH);
        const decipher = crypto.createDecipheriv("aes-256-gcm", this._key(salt), nonce, { authTagLength : TAG_LENGTH });
        decipher.setAAD(header);
        decipher.setAuthTag(data.subarray(data.length - TAG_LENGTH));
        const plain = decipher.update(data.subarray(HEADER_LENGTH, data.length - TAG_LENGTH));
        try {
            return Buffer.concat([plain, decipher.final()]);
        } catch (e) {
            throw new Error("Wrong password or the file was changed");
        }
    }

    _key(salt) {
        const id = salt.toString("hex");
        if( !this.keys.has(id) ) this.keys.set(id, crypto.scryptSync(this.password, salt, 32, SCRYPT));
        return this.keys.get(id);
    }
}

module.exports = FileCrypto;
