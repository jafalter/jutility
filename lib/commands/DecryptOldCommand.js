const crypto = require('crypto');
const Command = require('./Command');
const EncryptionCommand = require('./EncryptionCommand');
const FileCrypto = require('../FileCrypto');
const FileTree = require('../FileTree');
const Prompt = require('../Prompt');

/**
 * Decrypts files which were encrypted with encrypt or encrypt2 of version 1 (AES-256-CTR).
 * A wrong key can not be detected in this format, so the encrypted files are always kept.
 */
class DecryptOldCommand extends Command {

    _validateOptions() {
        return this.args.length === 1;
    }

    _usage() {
        return "USAGE: jutility decrypt-old [file or directory]";
    }

    async _exec() {
        const tree = new FileTree(this.args[0]);
        const target = EncryptionCommand.decryptedName(tree.name);
        const key = DecryptOldCommand._parse(await Prompt.secret("Key (32 characters, or 64 hex characters for encrypt2)"), 32, "key");
        const iv = DecryptOldCommand._parse(await Prompt.secret("IV (16 characters, or 32 hex characters for encrypt2)"), 16, "IV");
        tree.convertTo(target, (data) => {
            if( FileCrypto.isEncrypted(data) ) throw new Error("Not encrypted with version 1, use decrypt instead");
            const decipher = crypto.createDecipheriv("aes-256-ctr", key, iv);
            return Buffer.concat([decipher.update(data), decipher.final()]);
        });
        return `DONE, created ${target}. Please check its content, a wrong key can not be detected. ${tree.name} was kept, `
            + "remove it when everything is correct";
    }

    static _parse(input, length, what) {
        if( input.length === length * 2 && /^[0-9a-f]+$/i.test(input) ) return Buffer.from(input, "hex");
        const text = Buffer.from(input, "utf8");
        if( text.length !== length ) throw new Error(`The ${what} needs to be ${length} characters or ${length * 2} hex characters long`);
        return text;
    }
}

module.exports = DecryptOldCommand;
