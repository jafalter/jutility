const { spawnSync } = require('child_process');
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const FileCrypto = require('../lib/FileCrypto');
const FileTree = require('../lib/FileTree');
const version1 = require('./fixtures/version1.json');

const CMD = path.join(__dirname, '../bin/cmd.js');
const PASSWORD = "correct horse battery";

describe('Encryption', function () {
    this.timeout(20000);
    let dir;
    const cwd = process.cwd();

    beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jutility-')); });
    afterEach(() => {
        process.chdir(cwd);
        fs.rmSync(dir, { recursive : true, force : true });
    });

    const run = (input, ...args) => spawnSync(process.execPath, [CMD, ...args], { cwd : dir, input : input + "\n", encoding : 'utf8' });
    const ok = (...args) => {
        const r = run(...args);
        assert.strictEqual(r.status, 0, r.stderr);
        return r.stdout;
    };
    const fails = (expected, ...args) => {
        const before = snapshot();
        const r = run(...args);
        assert.strictEqual(r.status, 1);
        assert.match(r.stderr, expected);
        assert.deepStrictEqual(snapshot(), before);
    };
    const write = (name, content) => {
        fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive : true });
        fs.writeFileSync(path.join(dir, name), content);
    };
    const read = (name) => fs.readFileSync(path.join(dir, name));
    // All files with their content, and directories
    const snapshot = () => Object.fromEntries(fs.readdirSync(dir, { recursive : true }).sort().map((f) => {
        return [f.replace(/\\/g, '/'), fs.statSync(path.join(dir, f)).isDirectory() ? null : read(f).toString('hex')];
    }));

    it('Should encrypt and decrypt a file', () => {
        write('a.txt', 'Some text');
        ok(PASSWORD, 'encrypt', 'a.txt');
        assert.deepStrictEqual(Object.keys(snapshot()), ['enc_a.txt']);
        assert(!read('enc_a.txt').includes('Some text'));
        ok(PASSWORD, 'decrypt', 'enc_a.txt');
        assert.deepStrictEqual(Object.keys(snapshot()), ['a.txt']);
        assert.strictEqual(read('a.txt').toString(), 'Some text');
    });

    it('Should restore nested, empty and binary content of a directory', () => {
        write('f/top.txt', 'top');
        write('f/one/two/three/deep.bin', Buffer.from([0, 255, 13, 10, 128]));
        write('f/empty.txt', '');
        fs.mkdirSync(path.join(dir, 'f/emptydir'));
        const before = snapshot();
        ok(PASSWORD, 'encrypt', 'f/');
        assert(Object.keys(snapshot()).every(f => f.startsWith('enc_f')));
        ok(PASSWORD, 'decrypt', 'enc_f');
        assert.deepStrictEqual(snapshot(), before);
    });

    it('Should not reuse the key stream for the files of a directory', () => {
        const known = 'I know this file already', secret = 'the PIN of my card: 4711';
        write('f/1', known);
        write('f/2', secret);
        ok(PASSWORD, 'encrypt', 'f');
        const [a, b] = ['1', '2'].map(n => read('enc_f/' + n).subarray(37));
        const guess = Buffer.from(known).map((c, i) => c ^ a[i] ^ b[i]);
        assert.notStrictEqual(guess.toString(), secret);
        assert.notDeepStrictEqual(read('enc_f/1').subarray(25, 37), read('enc_f/2').subarray(25, 37));
    });

    it('Should use a new salt and nonce every time', () => {
        const [a, b] = [1, 2].map(() => new FileCrypto(PASSWORD).encrypt(Buffer.from('same')));
        assert.notDeepStrictEqual(a.subarray(9, 25), b.subarray(9, 25));
        assert.notDeepStrictEqual(a.subarray(25, 37), b.subarray(25, 37));
    });

    it('Should change nothing when the password is wrong', () => {
        write('f/a', 'a');
        write('f/b', 'b');
        ok(PASSWORD, 'encrypt', 'f');
        fails(/Wrong password/, 'wrong password', 'decrypt', 'enc_f');
    });

    it('Should detect a change of any part of the file', () => {
        const fc = new FileCrypto(PASSWORD);
        const data = fc.encrypt(Buffer.from('pay 100 EUR'));
        assert.strictEqual(fc.decrypt(data).toString(), 'pay 100 EUR');
        // One byte each of magic, version, salt, nonce, content and tag
        for( const i of [0, 8, 9, 25, 41, data.length - 1] ) {
            const changed = Buffer.from(data);
            changed[i] ^= 1;
            assert.throws(() => fc.decrypt(changed), undefined, 'byte ' + i);
        }
        for( const length of [0, 8, 30, 37, 52, data.length - 1] ) {
            assert.throws(() => fc.decrypt(data.subarray(0, length)), undefined, 'length ' + length);
        }
    });

    it('Should change nothing when one file of a directory was manipulated', () => {
        write('f/a', 'a');
        write('f/b', 'b');
        ok(PASSWORD, 'encrypt', 'f');
        const changed = read('enc_f/b');
        changed[37] ^= 1;
        write('enc_f/b', changed);
        fails(/Wrong password or the file was changed/, PASSWORD, 'decrypt', 'enc_f');
    });

    it('Should not overwrite existing files', () => {
        write('a', 'new');
        write('enc_a', 'old');
        fails(/enc_a already exists/, PASSWORD, 'encrypt', 'a');
        fs.unlinkSync(path.join(dir, 'enc_a'));
        ok(PASSWORD, 'encrypt', 'a');
        write('a', 'other');
        fails(/a already exists/, PASSWORD, 'decrypt', 'enc_a');
    });

    it('Should refuse directories with links', () => {
        write('target/z', 'z');
        write('f/a', 'a');
        fs.symlinkSync(path.join(dir, 'target'), path.join(dir, 'f/link'), 'junction');
        fails(/is a link or a special file/, PASSWORD, 'encrypt', 'f');
        assert(fs.lstatSync(path.join(dir, 'f/link')).isSymbolicLink());
    });

    it('Should keep files which were changed or added in the meantime', () => {
        write('f/a', 'a');
        write('f/z', 'z');
        process.chdir(dir);
        const tree = new FileTree('f');
        tree.convertTo('g', d => d);
        write('f/a', 'changed');
        assert.throws(() => tree.removeOriginal('g'), /g is complete, but f could not be fully removed/);
        assert.strictEqual(read('f/a').toString(), 'changed');
        write('h/a', 'a');
        const second = new FileTree('h');
        second.convertTo('i', d => d);
        write('h/new', 'new');
        assert.throws(() => second.removeOriginal('i'));
        assert.strictEqual(read('h/new').toString(), 'new');
    });

    it('Should keep the original when the result can not be converted back', () => {
        write('a', 'a');
        process.chdir(dir);
        const before = snapshot();
        assert.throws(() => new FileTree('a').convertTo('b', d => d, () => Buffer.from('x')), /not correct/);
        assert.deepStrictEqual(snapshot(), before);
    });

    it('Should refuse invalid input', () => {
        write('f/a', 'a');
        fails(/USAGE/, PASSWORD, 'encrypt');
        fails(/no longer accepted/, PASSWORD, 'encrypt', 'f', 'key', 'iv');
        fails(/paths are not allowed/, PASSWORD, 'encrypt', 'f/a');
        fails(/paths are not allowed/, PASSWORD, 'encrypt', '..');
        fails(/does not exist/, PASSWORD, 'encrypt', 'nope');
        fails(/at least 8/, 'short', 'encrypt', 'f');
        fails(/Missing input/, '', 'encrypt', 'f');
        fails(/encrypt instead/, PASSWORD, 'encrypt2', 'f');
        fails(/decrypt-old/, PASSWORD, 'decrypt', 'f');
    });

    describe('Files of version 1', () => {
        const v1 = version1.encrypt, v2 = version1.encrypt2;

        it('Should decrypt a nested directory and keep the encrypted files', () => {
            for( const f in v1.encrypted ) write('enc_dir/' + f, Buffer.from(v1.encrypted[f], 'hex'));
            ok(v1.key + "\n" + v1.iv, 'decrypt-old', 'enc_dir');
            for( const f in v1.plain ) {
                assert.strictEqual(read('dir/' + f).toString(), v1.plain[f]);
                assert.strictEqual(read('enc_dir/' + f).toString('hex'), v1.encrypted[f]);
            }
        });

        it('Should decrypt a file of encrypt2', () => {
            write('enc_one.txt', Buffer.from(v2.encrypted, 'hex'));
            assert.match(ok(v2.key + "\n" + v2.iv, 'decrypt-old', 'enc_one.txt'), /check its content/);
            assert.strictEqual(read('one.txt').toString(), v2.plain);
            assert(fs.existsSync(path.join(dir, 'enc_one.txt')));
        });

        it('Should refuse a key with the wrong length and files of the new version', () => {
            write('enc_a', 'x');
            fails(/key needs to be/, "abc\n" + v1.iv, 'decrypt-old', 'enc_a');
            write('b', 'b');
            ok(PASSWORD, 'encrypt', 'b');
            fails(/use decrypt instead/, v1.key + "\n" + v1.iv, 'decrypt-old', 'enc_b');
        });
    });
});
