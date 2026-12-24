const assert = require('assert');
const main = require('../bin/cmd');

describe('Tests for the Passphrase Command', () => {

    it('Should execute a Passphrase Command but fail due to non integer length argument', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "passphrase",
            "dogecoin"
        ];
        process.argv = mockv;
        await assert.rejects(main(), /^Error: USAGE/);
    });

    it('Should execute a Passphrase Command but fail due to no length argument present', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "passphrase",
        ];
        process.argv = mockv;
        await assert.rejects(main(), /^Error: USAGE/);
    });

    it('Should execute a Passphrase Command but fail due to to much arguments specified', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "passphrase",
            "2",
            "Dogecoin"
        ];
        process.argv = mockv;
        await assert.rejects(main(), /^Error: USAGE/);
    });

    it('Should execute a Passphrase Command and return a valid passphrase with 5 words', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "passphrase",
            "5"
        ];
        process.argv = mockv;
        const result = await main();
        assert(result.length > 0);
    });
});

describe('Dictionaries', () => {
    const Util = require('../lib/Util');
    const fs = require('fs');

    it('Should be read with any line ending', () => {
        const original = fs.readFileSync;
        try {
            for( const eol of ["\n", "\r\n", "\r"] ) {
                fs.readFileSync = () => ["eins", "zwei", ""].join(eol);
                assert.deepStrictEqual(Util.readDictionary('x'), ["eins", "zwei"]);
            }
        } finally {
            fs.readFileSync = original;
        }
    });

    it('Should have readable last names', () => {
        const names = Util.readDictionary('lnames.dic', 'utf16le');
        assert(names.length > 80000);
        assert(names.every(n => !n.includes("\0")));
    });
});
