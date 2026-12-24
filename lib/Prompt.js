const readline = require('readline');
const { Writable } = require('stream');

let pipedLines = null;

class Prompt {

    /**
     * Ask for a secret without showing what is typed.
     * When the input is not a terminal one line per question is read from it.
     * @param question {string}
     * @return {Promise<string>}
     */
    static async secret(question) {
        if( !process.stdin.isTTY ) return Prompt._pipedLine();
        return new Promise((resolve, reject) => {
            const muted = new Writable({ write : (chunk, encoding, cb) => cb() });
            const rl = readline.createInterface({ input : process.stdin, output : muted, terminal : true });
            let answer = null;
            rl.on('close', () => {
                process.stderr.write("\n");
                if( answer === null ) reject(new Error("Cancelled"));
                else resolve(answer);
            });
            process.stderr.write(question + ": ");
            rl.question("", (a) => {
                answer = a;
                rl.close();
            });
        });
    }

    /**
     * Ask for a new password, on a terminal it has to be repeated
     * @return {Promise<string>}
     */
    static async newPassword() {
        const password = await Prompt.secret("Password");
        if( password.length < 8 ) throw new Error("The password needs to have at least 8 characters");
        if( process.stdin.isTTY && await Prompt.secret("Repeat the password") !== password ) {
            throw new Error("The passwords are not the same");
        }
        return password;
    }

    static async _pipedLine() {
        if( pipedLines === null ) {
            const chunks = [];
            for await (const c of process.stdin) chunks.push(c);
            pipedLines = Buffer.concat(chunks).toString('utf8').split(/\r?\n/);
        }
        const line = pipedLines.shift();
        if( !line ) throw new Error("Missing input");
        return line;
    }
}

module.exports = Prompt;
