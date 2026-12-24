const Command = require('./Command');
const Util = require('../Util');

class PassphraseCommand extends Command {

    _validateOptions() {
        return this.args.length === 1 && Util.isLength(this.args[0]);
    }

    _usage() {
        return "USAGE: jutility passphrase [length]"
    }

    async _exec() {
        const words = Util.readDictionary('german.dic');
        let phrase = "";
        for( let i = 0; i < this.args[0]; i++ ) {
            const word = words[Util.getRandomNum(words.length)];
            phrase += word.charAt(0).toUpperCase() + word.substring(1);
        }
        return phrase;
    }
}

module.exports = PassphraseCommand;
