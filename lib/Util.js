const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class Util {

    /**
     * Get a cryptographically secure random number
     * @param max {number} exclusive upper bound
     * @return {number} between 0 and max - 1
     */
    static getRandomNum(max) {
        return crypto.randomInt(max);
    }

    /**
     * Check if a command line argument is a usable length
     * @return {boolean}
     */
    static isLength(arg) {
        return /^[1-9]\d{0,4}$/.test(String(arg));
    }

    /**
     * Read a dictionary from the res directory, with any kind of line ending
     * @return {string[]}
     */
    static readDictionary(name, encoding = 'utf8') {
        return fs.readFileSync(path.join(__dirname, '../res', name), encoding)
            .replace(/^\uFEFF/, '').split(/\r\n|\r|\n/).filter(w => w.length > 0);
    }
}

module.exports = Util;
