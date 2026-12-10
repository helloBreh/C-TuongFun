import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const nextBin = path.resolve(process.cwd(), 'node_modules/next/dist/bin/next');
const wasmDir = path.resolve(process.cwd(), 'node_modules/@next/swc-wasm-nodejs');

const env = { ...process.env };
if (process.platform === 'android' && !env.NEXT_TEST_WASM_DIR && existsSync(wasmDir)) {
  env.NEXT_TEST_WASM_DIR = wasmDir;
}

const child = spawn(process.execPath, [nextBin, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env,
});

child.on('exit', (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
  } else {
    process.exit(code ?? 0);
  }
});
