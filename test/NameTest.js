const assert = require('assert');
const main = require('../bin/cmd');
const Util = require('../lib/Util');

describe('Tests for the Name Command', () => {
    const firstNames = new Set(Util.readDictionary('fnames.dic'));
    const lastNames = new Set(Util.readDictionary('lnames.dic', 'utf16le'));

    // Names can contain spaces themselves, so every space could be the one between first and last name
    const isName = (result) => [...result.matchAll(/ /g)].some(({ index }) => {
        return firstNames.has(result.substring(0, index)) && lastNames.has(result.substring(index + 1));
    });

    for( const command of ["name", "NAME", "Name"] ) {
        it('Should generate a random name consisting of a first and last name with ' + command, async () => {
            process.argv = ["node.exe", "cmd.js", command];
            const result = await main();
            assert(isName(result), result);
        });
    }

    it('Should support first names which contain a space', async () => {
        const index = Util.readDictionary('fnames.dic').findIndex(n => /\S \S/.test(n));
        assert(index >= 0);
        const original = Util.getRandomNum;
        // The first name is picked first
        const picks = [index, 0];
        Util.getRandomNum = () => picks.shift();
        try {
            process.argv = ["node.exe", "cmd.js", "name"];
            const result = await main();
            assert(result.match(/ /g).length > 1, result);
            assert(isName(result), result);
        } finally {
            Util.getRandomNum = original;
        }
    });

    it('Should fail because unknown arguments were given to the command', async () => {
        process.argv = ["node.exe", "cmd.js", "name", "something"];
        await assert.rejects(main(), /^Error: USAGE/);
    });
});
