## Jutility

> A simple command line utility tool I have written for myself which can generate random secure passwords and passphrases, as well as AES encrypt files or directories. The name comes from my first name Jakob.

Random numbers come from the cryptographically secure generator of Node.js. The tool has no dependencies and needs Node.js 20 or newer. 

### Install

```
npm install -g jutility
```

### Usage

#### Password Generation

```
jutility password [length] [noNumbers] [noSymbols] [noUpper] [noSimilar]
```
* `length` [required] definies the length of the password
* `noNumbers` [optional] password will not contain any numbers
* `noSymbols` [optional] password will not contain any symbols
* `noUpper` [optional] password will not contain any uppercase letters
* `noSimilar` [optional] password will not contain characters that look similar, like i, l, I, 1, o, O and 0

#### Passphrase Generation

```
jutility passphrase [length]
```
* `length` [required] of how much words the Passphrase should consist of

At the moment the Passphrase Generator uses a german dictionary consisting of about 1.9 million words.
You could easily change the used dictionary by changing the file in `res/german.dic` or add your own file.
The current code requires each word in a file to be seperated by newline.

#### Name Generation

```
jutility name
```

Will generate a name consiting of a randomly choosen first and last name. The dictionaries used for this
can be found in `res` directory

#### Encryption

```
jutility [encrypt|decrypt] [file or directory]
```

Navigate to the file or directory first, paths are not supported. You will be asked for a password, a good one can be generated
with `jutility passphrase 5`. There is no way to get the files back without it.

`encrypt` creates `enc_[name]` and `decrypt` turns it back into `[name]`. The original is removed only after the new file or
directory is complete. Existing files are never overwritten, and with a wrong password nothing is changed.

The content is encrypted with AES-256-GCM, with a key derived from the password with scrypt. Changes to an encrypted file are detected. Good to know:

* The names, sizes and structure of the files are not hidden. It is also not detected if whole files are removed, renamed or swapped
* Directories containing links are not supported and will be refused
* Removed originals are not wiped and may be recoverable from the disk
* You need enough free space for a second copy, and single files can not be larger than 2 GB
* If the process is killed, an unfinished directory or file starting with `.jutility-` can be left behind, which may contain decrypted data

When the input is not a terminal, the password is read from the first line of it.

#### Files encrypted with version 1

Version 1 used the same key and IV for all files of a directory, which **makes it possible to read them without the key**, and did not detect
changes or a wrong key. Please decrypt those files and encrypt them again:

```
jutility decrypt-old [file or directory]
```

You will be asked for the key and the IV. This works for files created with `encrypt` and `encrypt2`, including nested directories which
version 1 could not decrypt. The encrypted files are kept, because a wrong key can not be detected. Check the result before you remove them.
