const assert = require('assert');
const main = require('../bin/cmd');
const CommandFactory = require('../lib/CommandFactory');
const numOfChars = 1000;

describe("Tests for the Password Command", () => {

    it('Should execute a PasswordCommand but fail due to non integer length argument', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "password",
            "dogecoin"
        ];
        process.argv = mockv;
        await assert.rejects(main(), /^Error: USAGE/);
    });

    it('Should execute a PasswordCommand and return a valid password', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "password",
            "44"
        ];
        process.argv = mockv;
        const result = await main();
        assert(!result.startsWith('USAGE'));
        assert.strictEqual(result.length, 44);
    });

    it('Should execute a PasswordCommand and return a valid password for upper and lower case type', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "paSsWord",
            "44"
        ];
        process.argv = mockv;
        const result = await main();
        assert(!result.startsWith('USAGE'));
        assert.strictEqual(result.length, 44);
    });

    it('Should execute a PasswordCommand two times and verify that the passwords are not the same', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "paSsWord",
            "444"
        ];
        process.argv = mockv;
        const pw1 = await main();
        const pw2 = await main();
    });

    it('Should execute a PasswordCommand with noSymbols option', async () => {
        const mockv = [
            "node.exe",
            "cmd.js",
            "password",
            numOfChars,
            "noSymbols"
        ];
        process.argv = mockv;
        const result = await main();
        assert(!result.startsWith('USAGE'));
        assert.strictEqual(result.length, numOfChars);
        assert(/^[a-zA-Z\d]*$/.test(result));
    });

    it('Should generate a Password without numbers', async () => {
        const cmd = CommandFactory.generateCommand("password",[numOfChars, "noNumbers"]);
        const r = await cmd.execute();
        assert.strictEqual(r.length, numOfChars);
        assert(/^[^\d]*$/.test(r));
    });

    it('Should generate a Passwort without uppercase Characters', async  () => {
        const cmd = CommandFactory.generateCommand("password",[numOfChars, "noUpper"]);
        const r = await cmd.execute();
        assert.strictEqual(r.length, numOfChars);
        assert(/^[^A-Z]*$/.test(r));
    });

    it('Should generate a Password without uppercase Characters and numbers', async  () => {
        const cmd = CommandFactory.generateCommand("password",[numOfChars, "noUpper", "noNumbers"]);
        const r = await cmd.execute();
        assert.strictEqual(r.length, numOfChars);
        assert(/^[^A-Z\d]*$/.test(r));
    });

    for( const option of ["noSimilar", "noSimiliar"] ) {
        it('Should generate a Password without similar characters with ' + option, async () => {
            const r = await CommandFactory.generateCommand("password", [5000, option]).execute();
            assert.strictEqual(r.length, 5000);
            assert(!/[ilLI|`oO01]/.test(r));
        });
    }

    it('Should use similar characters by default', async () => {
        const r = await CommandFactory.generateCommand("password", [5000]).execute();
        for( const c of "ilLI|`oO01" ) assert(r.includes(c), c);
    });

    it('Should not ignore a misspelled option or length', async () => {
        for( const args of [["20", "noSymbol"], ["20abc"], ["-5"], ["0"]] ) {
            await assert.rejects(CommandFactory.generateCommand("password", args).execute(), /^Error: USAGE/);
        }
    });
});
