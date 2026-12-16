// Creates .env from .env.example, without ever overwriting an existing .env.
import { constants, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = fileURLToPath(new URL('../.env.example', import.meta.url));
const target = fileURLToPath(new URL('../.env', import.meta.url));

try {
  copyFileSync(source, target, constants.COPYFILE_EXCL);
  console.log('Created .env from .env.example');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('.env already exists, left unchanged');
}
