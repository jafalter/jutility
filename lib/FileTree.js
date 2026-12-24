const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Converts a file or a directory in the current directory into a new one,
 * without ever overwriting something or leaving a half finished result.
 */
class FileTree {

    /**
     * @param arg {string} name of a file or directory in the current directory
     */
    constructor(arg) {
        this.name = arg.replace(/[/\\]+$/, "");
        if( this.name === "" || this.name === "." || this.name === ".." || /[/\\]/.test(this.name) ) {
            throw new Error("Please navigate to the file or folder you want to encrypt, paths are not allowed");
        }
        this.base = process.cwd();
        if( !fs.existsSync(this._abs(this.name)) ) throw new Error("Directory or file does not exist");
        // Parents always come before their children
        this.entries = [];
        this._collect("");
    }

    _abs(name, rel = "") {
        return path.join(this.base, name, rel);
    }

    _collect(rel) {
        const stat = fs.lstatSync(this._abs(this.name, rel));
        if( !stat.isFile() && !stat.isDirectory() ) {
            throw new Error(path.join(this.name, rel) + " is a link or a special file, which is not supported. The original was not changed");
        }
        this.entries.push({ rel, stat, dir : stat.isDirectory() });
        if( stat.isDirectory() ) {
            for( const child of fs.readdirSync(this._abs(this.name, rel)).sort() ) this._collect(path.join(rel, child));
        }
    }

    /**
     * Write the converted copy. It only appears under its final name when all files succeeded.
     *
     * @param target {string} name of the copy
     * @param convert {function(Buffer): Buffer}
     * @param revert {function(Buffer): Buffer} if given, used to check that the written files can be converted back
     */
    convertTo(target, convert, revert) {
        this._assertFree(target);
        const tmp = ".jutility-" + crypto.randomBytes(8).toString("hex");
        try {
            for( const { rel, dir } of this.entries ) {
                const out = this._abs(tmp, rel);
                if( dir ) {
                    fs.mkdirSync(out, { mode : 0o700 });
                    continue;
                }
                try {
                    const content = fs.readFileSync(this._abs(this.name, rel));
                    const converted = convert(content);
                    fs.writeFileSync(out, converted, { flag : "wx", mode : 0o600, flush : true });
                    const written = fs.readFileSync(out);
                    if( !written.equals(converted) || (revert && !revert(written).equals(content)) ) {
                        throw new Error("The written file is not correct");
                    }
                } catch (e) {
                    throw new Error(path.join(this.name, rel) + ": " + e.message + ". The original was not changed");
                }
            }
            for( const { rel, stat } of [...this.entries].reverse() ) fs.chmodSync(this._abs(tmp, rel), stat.mode & 0o777);
            this._assertFree(target);
            fs.renameSync(this._abs(tmp), this._abs(target));
        } finally {
            fs.rmSync(this._abs(tmp), { recursive : true, force : true });
        }
    }

    /**
     * Remove the original. Files which were changed or added in the meantime are kept.
     * @param target {string} name of the finished copy
     */
    removeOriginal(target) {
        try {
            for( const { rel, stat, dir } of [...this.entries].reverse() ) {
                const file = this._abs(this.name, rel);
                if( dir ) {
                    fs.rmdirSync(file);
                    continue;
                }
                const now = fs.lstatSync(file);
                if( now.size !== stat.size || now.mtimeMs !== stat.mtimeMs ) throw new Error(file + " was changed in the meantime");
                fs.unlinkSync(file);
            }
        } catch (e) {
            throw new Error(target + " is complete, but " + this.name + " could not be fully removed: " + e.message);
        }
    }

    _assertFree(target) {
        if( fs.lstatSync(this._abs(target), { throwIfNoEntry : false }) ) {
            throw new Error(target + " already exists, please rename or remove it first. The original was not changed");
        }
    }
}

module.exports = FileTree;
