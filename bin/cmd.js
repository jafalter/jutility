#!/usr/bin/env node

const CommandFactory = require('../lib/CommandFactory');

const main = async () => {
    if( process.argv.length < 3 ) throw new Error("At least one argument is expected");
    const [type, ...args] = process.argv.slice(2);
    return await CommandFactory.generateCommand(type, args).execute();
};

module.exports = main;

if( require.main === module ) {
    main().then((r) => {
        console.log(r);
    }).catch((e) => {
        console.error(e.message);
        process.exitCode = 1;
    });
}
