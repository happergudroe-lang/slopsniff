#!/usr/bin/env node
import { main } from '../src/cli.mjs';
import { VERSION } from '../src/version.mjs';

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((err) => {
    process.stderr.write(`slopsniff: unexpected error: ${err && err.stack ? err.stack : err}\n`);
    process.stderr.write(`slopsniff v${VERSION} — please report this at https://github.com/happergudroe-lang/slopsniff/issues\n`);
    process.exitCode = 2;
  });
