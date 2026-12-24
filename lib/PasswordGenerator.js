const Util = require('./Util');
const lowercase = 'abcdefghijklmnopqrstuvwxyz',
    uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    numbers = '0123456789',
    symbols = '!@#$%^&*()+_-=}{[]|:;"/?.><,`~',
    similarCharacters = /[ilLI|`oO01]/g;

class PasswordGenerator {

    static generate(options) {
        options = Object.assign({
            length : 10,
            numbers : true,
            symbols : true,
            uppercase : true,
            excludeSimilarCharacters : false
        }, options);

        let pool = lowercase;
        if( options.uppercase ) pool += uppercase;
        if( options.numbers ) pool += numbers;
        if( options.symbols ) pool += symbols;
        if( options.excludeSimilarCharacters ) pool = pool.replace(similarCharacters, '');

        let pw = "";
        for( let i = 0; i < options.length; i++ ) {
            pw += pool[Util.getRandomNum(pool.length)];
        }
        return pw;
    }
}

module.exports = PasswordGenerator;
