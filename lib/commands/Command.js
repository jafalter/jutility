class Command {

    constructor(args) {
        this.args = args;
    }

    /**
     * Execute the command
     * @return {Promise<string>} Result, rejects with the usage when the arguments are invalid
     */
    async execute() {
        const valid = this._validateOptions();
        if( !valid ) { throw new Error(this._usage()); }
        else { return await this._exec(); }
    }

    /**
     * Validate if all required arguments for the command are present
     * @return {boolean} will return true if all are present else false
     */
    _validateOptions() {
        return false;
    }

    /**
     * Print usage string of the command
     * @return {string}
     */
    _usage() {
        throw new Error("Usage not implemented");
    }

    /**
     * Actual execution, should be implemented in a subtype
     * @private
     */
    async _exec () {
        throw new Error("Exec not implemented");
    }
}

module.exports = Command;
