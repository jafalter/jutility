const Command = require('./Command');
const Util = require('../Util');

class NameCommand extends Command {

    _validateOptions() {
        return this.args.length === 0;
    }

    _usage() {
        return "USAGE: jutility name";
    }

    async _exec() {
        const firstNames = Util.readDictionary('fnames.dic');
        const lastNames = Util.readDictionary('lnames.dic', 'utf16le');
        return `${firstNames[Util.getRandomNum(firstNames.length)]} ${lastNames[Util.getRandomNum(lastNames.length)]}`;
    }
}

module.exports = NameCommand;
