import { readFileSync } from 'node:fs';
import { reconcile } from './ledger.mjs';

const [file, start, end] = process.argv.slice(2);
if (!file || !start || !end) {
  console.error('Usage: node cli.mjs records.json START_UTC END_UTC');
  process.exitCode = 2;
} else {
  try {
    console.log(JSON.stringify(reconcile(JSON.parse(readFileSync(file, 'utf8')), start, end), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
