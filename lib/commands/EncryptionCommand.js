const Command = require('./Command');
const FileCrypto = require('../FileCrypto');
const FileTree = require('../FileTree');
const Prompt = require('../Prompt');

class EncryptionCommand extends Command {

    constructor(args, mode) {
        super(args);
        this.mode = mode;
    }

    _validateOptions() {
        if( this.args.length === 3 ) {
            throw new Error("Key and IV are no longer accepted as arguments, you will be asked for a password instead. "
                + "Use decrypt-old for files which were encrypted with version 1");
        }
        return this.args.length === 1;
    }

    _usage() {
        return "USAGE: jutility [encrypt|decrypt] [file or directory]";
    }

    async _exec() {
        const tree = new FileTree(this.args[0]);
        let target;
        if( this.mode === "ENCRYPT" ) {
            target = "enc_" + tree.name.replace(/^dec_(?=.)/, "");
            const fc = new FileCrypto(await Prompt.newPassword());
            tree.convertTo(target, d => fc.encrypt(d), d => fc.decrypt(d));
        }
        else {
            target = EncryptionCommand.decryptedName(tree.name);
            const fc = new FileCrypto(await Prompt.secret("Password"));
            tree.convertTo(target, d => fc.decrypt(d));
        }
        tree.removeOriginal(target);
        return "DONE, created " + target;
    }

    static decryptedName(name) {
        return /^enc_./.test(name) ? name.substring(4) : "dec_" + name;
    }
}

module.exports = EncryptionCommand;
