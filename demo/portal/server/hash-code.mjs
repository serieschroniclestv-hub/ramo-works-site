// Turn a customer's access code into the hash that goes in access-codes.json.
// Usage:  node hash-code.mjs        (then type the code and press Enter; it is not stored anywhere)
import crypto from 'node:crypto';
import readline from 'node:readline';
const rl = readline.createInterface({ input: process.stdin, output: process.stderr, terminal: false });
process.stderr.write('Access code: ');
rl.once('line', (code) => {
  console.log(crypto.createHash('sha256').update(code.trim(), 'utf8').digest('hex'));
  rl.close();
});
