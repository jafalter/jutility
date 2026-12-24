const Command = require('./Command.js');
const PasswordGenerator = require('../PasswordGenerator');
const Util = require('../Util');

// The README of version 1 spelled it noSimiliar
const OPTIONS = ["noNumbers", "noSymbols", "noUpper", "noSimilar", "noSimiliar"];

class PasswordCommand extends Command {

    _validateOptions() {
        const [length, ...options] = this.args;
        return Util.isLength(length) && options.every(o => OPTIONS.includes(o));
    }

    _usage() {
        return "USAGE: jutility password [length] [noNumbers] [noSymbols] [noUpper] [noSimilar]";
    }

    async _exec() {
        return PasswordGenerator.generate({
            length : Number(this.args[0]),
            numbers : !this.args.includes("noNumbers"),
            symbols : !this.args.includes("noSymbols"),
            uppercase : !this.args.includes("noUpper"),
            excludeSimilarCharacters : this.args.includes("noSimilar") || this.args.includes("noSimiliar")
        });
    }
}

module.exports = PasswordCommand;
