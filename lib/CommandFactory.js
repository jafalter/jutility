const PasswordCommand = require('./commands/PasswordCommand');
const PassPhraseCommand = require('./commands/PassphraseCommand');
const EncryptionCommand = require('./commands/EncryptionCommand');
const DecryptOldCommand = require('./commands/DecryptOldCommand');
const NameCommand = require('./commands/NameCommand');

class CommandFactory {

    /**
     * Create a command object to be executed
     *
     * @param type {string} can be either password | passphrase | name | encrypt | decrypt | decrypt-old
     * @param args {[]} series of options passed to the command
     * @return {Command}
     */
    static generateCommand(type, args) {
        switch (type.toUpperCase()) {
            case "PASSWORD" :
                return new PasswordCommand(args);
            case "PASSPHRASE" :
                return new PassPhraseCommand(args);
            case "ENCRYPT" :
                return new EncryptionCommand(args, "ENCRYPT");
            case "DECRYPT":
                return new EncryptionCommand(args, "DECRYPT");
            case "DECRYPT-OLD":
                return new DecryptOldCommand(args);
            case "NAME":
                return new NameCommand(args);
            case "ENCRYPT2":
                throw new Error("encrypt2 was removed because it was insecure, use encrypt instead");
            case "DECRYPT2":
                throw new Error("decrypt2 was removed, use decrypt-old for files which were encrypted with version 1");
            default:
                throw new Error(type + " is not a valid command type");
        }
    }
}

module.exports = CommandFactory;
